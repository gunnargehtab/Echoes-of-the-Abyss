/**
 * Runs in the page before its own scripts (drive.mjs, INIT_SCRIPT). `last.sh` puts `OLD_HORN` above it: the model of
 * before #2469 in base64, handed to the page in place of the tree's, or null for the tree's own.
 */
{
  const real = window.fetch;
  window.fetch = async (what, ...rest) => {
    if (!/clarion-hadron[^/]*\.glb/.test(String(what?.url ?? what))) return real(what, ...rest);
    const bytes =
      OLD_HORN === null
        ? await (await real(what, ...rest)).arrayBuffer()
        : Uint8Array.from(atob(OLD_HORN), (c) => c.charCodeAt(0)).buffer;
    // Only the model with an inside has this part.
    window.__hornInside = new TextDecoder().decode(bytes).includes('array_throat');
    return new Response(bytes);
  };
}
