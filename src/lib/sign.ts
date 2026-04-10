import md5 from "crypto-js/md5";

export function sign(signkey: string) {
  const ts = Math.floor(Date.now() / 1000);
  const key = String(signkey ?? "");
  const sign_code = md5(`${key}fz${ts}`);
  return {
    sign_ts: ts,
    sign_code: sign_code.toString(),
  };
}
