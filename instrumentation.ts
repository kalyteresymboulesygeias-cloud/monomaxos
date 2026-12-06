export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production" && process.env.WEBSUB_PING !== "off") {
    const { pingWhenLive } = await import("./lib/websub-on-deploy");
    pingWhenLive();
  }
}
