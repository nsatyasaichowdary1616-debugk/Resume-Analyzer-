import { randomBytes } from "node:crypto";
const token = () => randomBytes(32).toString("hex");
export function instructor(auto, now = Date.now) {
  let ticket = auto ? token() : null;
  const deadline = now() + 120000;
  let session = null;
  return {
    launch(url) {
      return ticket ? url + "/#launch=" + ticket : url;
    },
    authorized(key) {
      return Boolean(session) && key === session;
    },
    exchange(input) {
      if (ticket && input?.ticket === ticket && now() < deadline) {
        ticket = null;
        session = token();
        return session;
      }
      return this.authorized(input?.session) ? session : null;
    },
    lock(key) {
      if (this.authorized(key)) session = null;
    },
  };
}
