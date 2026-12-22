// Alternate Pages hostname only. The actual Next.js application runs on Workers.
export default {
  async fetch(request) {
    const source = new URL(request.url);
    if (source.hostname === "times-health.anchit-tandon.com") {
      return new Response("Canonical application routing unavailable", {status:503,headers:{"Cache-Control":"no-store"}});
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Use the canonical Times Health+ website.", {status:405,headers:{"Allow":"GET, HEAD","Cache-Control":"no-store"}});
    }
    // Assign only the origin; preserve path and query, never allow an external redirect.
    source.protocol = "https:";
    source.hostname = "times-health.anchit-tandon.com";
    source.port = "";
    source.username = "";
    source.password = "";
    return new Response(null,{status:308,headers:{"Location":source.href,"Cache-Control":"no-store"}});
  }
};
