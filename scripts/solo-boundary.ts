// A regression check for known pilot paths and common transports. Device traffic
// observation and dependency review remain separate release checks.
export function inspectSource(path: string, source: string) {
  if (/(?:^|\/)(?:together|circle|eclipse|duet)(?:[./-]|$)/i.test(path)) return false;
  const code =
    path === 'app/help.tsx'
      ? source.replace("Linking.openURL('https://988lifeline.org/')", '')
      : source;
  return !/quiet together|railway\.app|circleRequest|circleOrigin|\b(?:fetch\s*\(|XMLHttpRequest|WebSocket|URLSession|NSURLSession|NWConnection|axios\b)|(?:https?|wss?):\/\//i.test(
    code,
  );
}
