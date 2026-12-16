// Asks the API to create and push the notifications due now: every 15 minutes, 7:30 am to 9:15 pm India time.
// Not overnight: each call wakes the free Render server, and a round-the-clock schedule would use up the
// workspace's free instance hours. The API sleeps when idle, so the first call may wait about a minute.
export default {
  async scheduled(_event, env) {
    const res = await fetch(`${env.API_URL}/api/notifications/run/`, { method: "POST", headers: { "X-Cron-Secret": env.CRON_SECRET } })
    console.log(res.status, await res.text())
  },
}
