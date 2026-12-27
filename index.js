// Посредник GymTrack → GigaChat (Yandex Cloud Functions, Node.js 18+)
// Переменные: APP_PASSWORD, GIGA_KEY, NODE_EXTRA_CA_CERTS=/function/code/russian_ca.pem
const { randomUUID } = require("crypto");
const API = "https://api.giga.chat/v1";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type,X-App-Password,X-Giga-Key", "Access-Control-Allow-Methods": "POST,OPTIONS" };
const out = (statusCode, data) => ({ statusCode, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify(data) });

async function call(url, opt) {
  const r = await fetch(url, opt);
  if (!r.ok) throw new Error(`GigaChat ${r.status}`);
  return r.json();
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return out(204, {});
  const h = Object.fromEntries(Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
  if (!process.env.APP_PASSWORD || h["x-app-password"] !== process.env.APP_PASSWORD) return out(401, { error: "Неверный пароль" });
  try {
    const { question = "", image } = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, "base64").toString() : event.body);
    const key = h["x-giga-key"] || process.env.GIGA_KEY;
    const { access_token } = await call("https://ngw.devices.sberbank.ru:9443/api/v2/oauth", {
      method: "POST",
      headers: { Authorization: `Basic ${key}`, RqUID: randomUUID(), "Content-Type": "application/x-www-form-urlencoded" },
      body: "scope=GIGACHAT_API_PERS",
    });
    const auth = { Authorization: `Bearer ${access_token}` };
    const msg = { role: "user", content: String(question).slice(0, 6000) };
    let fileId;
    if (image) {
      const form = new FormData();
      form.append("file", new Blob([Buffer.from(image, "base64")], { type: "image/jpeg" }), "photo.jpg");
      form.append("purpose", "general");
      fileId = (await call(`${API}/files`, { method: "POST", headers: auth, body: form })).id;
      msg.attachments = [fileId];
    }
    const res = await call(`${API}/chat/completions`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: JSON.stringify({ model: image ? "GigaChat-2-Pro" : "GigaChat-2", messages: [msg] }),
    });
    // фото после ответа удаляем из хранилища
    if (fileId) await fetch(`${API}/files/${fileId}/delete`, { method: "POST", headers: auth }).catch(() => {});
    return out(200, { answer: res.choices[0].message.content });
  } catch (e) {
    return out(502, { error: e.message });
  }
};
