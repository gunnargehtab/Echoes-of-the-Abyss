/**
 * A shader's own functions, run as JavaScript. The headless GL records draws
 * and no pixel, so a test of what a program draws runs the text the GPU
 * compiles, and not a copy of its arithmetic.
 *
 * GLSL parses as JavaScript once its declarations lose their types. What
 * JavaScript lacks is arithmetic on a vector and the swizzle, so TypeScript's
 * parser reads the text and each of those is printed as a call. It knows what
 * the programs run through it use: a built-in that is missing here throws by
 * its name, and a write to a component, a struct or a division of two whole
 * numbers would have to be added first.
 *
 * A whole program runs too, by its `main`: bind its inputs, and `out` gives
 * back its varyings and what it wrote for the GPU. A fragment that discards
 * itself leaves no colour.
 */
import ts from 'typescript';

/** A float, a vector's components, or a matrix's columns end to end as three keeps them. */
export type GlslValue = number | number[];
/** An array of uniforms, a value a slot. */
export type GlslSlots = GlslValue[];
/** A sampler: the texel at a coordinate. */
export type GlslSampler = (uv: number[]) => number[];

export interface GlslFunctions {
  /** Each function by its name. An `out` parameter is left off the call. */
  readonly call: Record<string, (...args: GlslValue[]) => GlslValue>;
  /** What the `out` parameters, the varyings and `gl_` were last left at, by their names. */
  readonly out: () => Record<string, GlslValue>;
}

/** A scalar's function, taken a component at a time as GLSL takes it. */
const each =
  (f: (...c: number[]) => number) =>
  (...of: GlslValue[]): GlslValue => {
    const wide = of.find((v): v is number[] => typeof v !== 'number');
    if (wide === undefined) return f(...(of as number[]));
    return wide.map((_, k) => f(...of.map((v) => (typeof v === 'number' ? v : v[k]!))));
  };
const vec =
  (size: number) =>
  (...of: GlslValue[]): number[] => {
    const all = of.flat();
    return all.length === 1 ? new Array<number>(size).fill(all[0]!) : all.slice(0, size);
  };
const times = each((a, b) => a * b);
const dot = (a: number[], b: number[]): number => a.reduce((sum, c, k) => sum + c * b[k]!, 0);
const read = (sampler: GlslSampler, uv: number[]): number[] => sampler(uv);

const BUILT_IN = {
  $add: each((a, b) => a + b),
  $sub: each((a, b) => a - b),
  $mul: (a: GlslValue, b: GlslValue): GlslValue =>
    typeof a !== 'number' && a.length === 16 && typeof b !== 'number'
      ? [0, 1, 2, 3].map((row) => b.reduce((sum, c, k) => sum + a[k * 4 + row]! * c, 0))
      : times(a, b),
  $div: each((a, b) => a / b),
  $neg: each((a) => -a),
  $of: (v: number[], letters: string): GlslValue => {
    const picked = [...letters].map((letter) => v['xyzwrgba'.indexOf(letter) % 4]!);
    return picked.length === 1 ? picked[0]! : picked;
  },
  vec2: vec(2),
  vec3: vec(3),
  vec4: vec(4),
  abs: each(Math.abs),
  exp: each(Math.exp),
  pow: each(Math.pow),
  sqrt: each(Math.sqrt),
  sin: each(Math.sin),
  cos: each(Math.cos),
  atan: each((y, x = 1) => Math.atan2(y, x)),
  floor: each(Math.floor),
  fract: each((v) => v - Math.floor(v)),
  step: each((edge, v) => (v < edge ? 0 : 1)),
  float: Number,
  int: Math.trunc,
  mod: each((v, by) => v - by * Math.floor(v / by)),
  min: each(Math.min),
  max: each(Math.max),
  clamp: each((v, lo, hi) => Math.min(hi, Math.max(lo, v))),
  mix: each((a, b, t) => a + (b - a) * t),
  smoothstep: each((lo, hi, v) => {
    const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    return t * t * (3 - 2 * t);
  }),
  dot,
  distance: (a: number[], b: number[]): number => Math.hypot(...a.map((c, k) => c - b[k]!)),
  length: (v: number[]): number => Math.sqrt(dot(v, v)),
  cross: ([ax, ay, az]: number[], [bx, by, bz]: number[]): number[] => [
    ay! * bz! - az! * by!,
    az! * bx! - ax! * bz!,
    ax! * by! - ay! * bx!,
  ],
  normalize: (v: number[]): number[] => v.map((c) => c / Math.sqrt(dot(v, v))),
  texture2D: read,
  textureLod: read,
  // Of a volume, whose coordinate has three parts.
  texture: read,
};

const { SyntaxKind: Kind } = ts;
/** The call each operator is printed as, and whether it also assigns. */
const OPERATORS = new Map<ts.SyntaxKind, { call: keyof typeof BUILT_IN; assigns: boolean }>([
  [Kind.PlusToken, { call: '$add', assigns: false }],
  [Kind.MinusToken, { call: '$sub', assigns: false }],
  [Kind.AsteriskToken, { call: '$mul', assigns: false }],
  [Kind.SlashToken, { call: '$div', assigns: false }],
  [Kind.PlusEqualsToken, { call: '$add', assigns: true }],
  [Kind.MinusEqualsToken, { call: '$sub', assigns: true }],
  [Kind.AsteriskEqualsToken, { call: '$mul', assigns: true }],
  [Kind.SlashEqualsToken, { call: '$div', assigns: true }],
]);

/** The text with every operator on a value, and every swizzle, as a call. */
function withCalls(text: string): string {
  const { factory } = ts;
  const call = (name: keyof typeof BUILT_IN, ...args: ts.Expression[]): ts.Expression =>
    factory.createCallExpression(factory.createIdentifier(name), undefined, args);
  const file = ts.createSourceFile('shader.js', text, ts.ScriptTarget.ES2020, false);
  const { transformed } = ts.transform(file, [
    (context) => (root) => {
      const visit = (from: ts.Node): ts.Node => {
        const node = ts.visitEachChild(from, visit, context);
        if (ts.isBinaryExpression(node)) {
          const operator = OPERATORS.get(node.operatorToken.kind);
          if (operator === undefined) return node;
          const done = call(operator.call, node.left, node.right);
          return operator.assigns ? factory.createAssignment(node.left, done) : done;
        }
        if (ts.isPrefixUnaryExpression(node) && node.operator === Kind.MinusToken) {
          return call('$neg', node.operand);
        }
        if (ts.isPropertyAccessExpression(node)) {
          return call('$of', node.expression, factory.createStringLiteral(node.name.text));
        }
        return node;
      };
      return ts.visitNode(root, visit) as ts.SourceFile;
    },
  ]);
  return ts.createPrinter().printFile(transformed[0]!);
}

/**
 * The functions a program's text declares, ready to run against one pixel's
 * uniforms and varyings at a time, each by its name.
 */
export function glslProgram(
  text: string
): (bound: Record<string, GlslValue | GlslSlots | GlslSampler>) => GlslFunctions {
  const inputs: string[] = [];
  const functions: string[] = [];
  const outs = ['gl_Position', 'gl_FragColor'];
  const varyings: string[] = [];
  const untyped = text
    .replace(
      /^\s*(uniform|varying|attribute) \w+ (\w+)(?:\[ \d+ \])?;$/gm,
      (_, kind: string, name: string) => {
        inputs.push(name);
        if (kind === 'varying') varyings.push(name);
        return '';
      }
    )
    .replace(/\bdiscard;/g, '{ gl_FragColor = undefined; return; }')
    .replace(/^\w+ (\w+)\(([^)]*)\) \{$/gm, (_, name: string, params: string) => {
      functions.push(name);
      const taken: string[] = [];
      for (const param of params.split(',').filter((p) => p.trim() !== '')) {
        const words = param.trim().split(/\s+/);
        (words[0] === 'out' ? outs : taken).push(words[words.length - 1]!);
      }
      return `function ${name}(${taken.join(', ')}) {`;
    })
    .replace(/\b(?:float|int|bool|vec[234]) (\w+)(?=\s*[=;])/g, 'let $1');
  const run = new Function(
    ...Object.keys(BUILT_IN),
    ...inputs,
    [
      ...outs.map((name) => `let ${name};`),
      withCalls(untyped),
      `return { call: { ${functions.join(', ')} }, out: () => ({ ${[...outs, ...varyings].join(', ')} }) };`,
    ].join('\n')
  ) as (...args: unknown[]) => GlslFunctions;
  return (bound) => run(...Object.values(BUILT_IN), ...inputs.map((name) => bound[name]));
}
