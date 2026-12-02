// Aanwezigheidsformulier WPL1: Stéphanie ondertekent elke stagedag.
// De dagen zelf staan hieronder in DAYS (Claude past ze aan op vraag van Alexander).
// GET  /api/stage                 -> { days }
// POST /api/stage { action: "sign", i, sig }  (intrekken is uitgeschakeld)
const crypto = require('crypto');

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const N = 24;
const KEY = 'stage:sig';

// Index 0-2 = week 1, 3-5 = week 2, ... 18-20 = week 7, 21-23 = week 8 (30 november - 2 december; vroegere inhaalweek).
const DAYS = {
  0: { datum: '2026-10-07', start: '09:00', einde: '17:00', taken: 'Eerste stagedag: kennismaking met het marketingteam en de werking van de afdeling; eerste brochures nagelezen.' },
  3: { datum: '2026-10-12', start: '09:00', einde: '17:00', taken: 'Brochures nagelezen en gecontroleerd; zo een beter beeld gekregen van de opleidingen van AMS.' },
  4: { datum: '2026-10-13', start: '09:00', einde: '17:00', taken: 'Geboekte tickets voor het event in het KMSKA gecontroleerd in Odoo.' },
  5: { datum: '2026-10-14', start: '09:00', einde: '17:00', taken: 'Brainstorm over wat AMS kan aanbieden tijdens de opendeurdagen; verder gewerkt in Odoo.' },
  6: { datum: '2026-10-19', start: '09:00', einde: '17:00', taken: 'Briefing website met Herwig; LinkedIn-carrousel met Tanée; vertaling post en correctie.' },
  7: { datum: '2026-10-20', start: '09:00', einde: '17:00', taken: 'Voorbereiding video voor Mirte; contacten mergen in Odoo voor Margo.' },
  8: { datum: '2026-10-21', start: '09:00', einde: '17:00', taken: 'Contacten mergen in Odoo voor Margo afgewerkt; maandkrantje AMS met Tanée; video bewerkt na feedback van Mirte; aanpassing in merge voor Els.' },
  9: { datum: '2026-10-26', start: '09:00', einde: '17:00', taken: 'Video afgewerkt voor Mirte; jobtitels van contacten aangevuld in Odoo; wireframes in Word en een verbeterdocument gemaakt voor de brochures.' },
  10: { datum: '2026-10-27', start: '09:00', einde: '17:00', taken: 'Websiteanalyse in Word en brochurecheck in Excel voor Stéphanie; social-mediapost voorbereid voor Mirte.' },
  11: { datum: '2026-10-28', start: '09:00', einde: '17:00', taken: 'Takenbord geordend; merchandise met Margo; door AI gemaakte websiteanalyses verbeterd met Gwen; video\'s van Mirte op vraag van Stéphanie in 3 formaten gezet.' },
  12: { datum: '2026-11-09', start: '09:00', einde: '17:00', taken: 'Briefing over de goodiebags voor Tanée; verder gewerkt aan de brochures voor Gwen; merchandise met Gwen en Els.' },
  13: { datum: '2026-11-10', start: '09:00', einde: '17:00', taken: 'Goodiebags gevuld voor Tanée, volgende week ga ik hiermee verder; merchandise met Els.' },
  15: { datum: '2026-11-16', start: '09:00', einde: '17:00', taken: 'Goodiebags gevuld met pennen, blocnotes, schrijfboekjes, stickers en drinkbussen van AMS en ze naar een andere plek in het gebouw verhuisd voor Tanée.' },
  16: { datum: '2026-11-17', start: '09:00', einde: '17:00', taken: 'Verder gewerkt aan de goodiebags voor Tanée; 8 nieuwe landingspagina\'s nagekeken op spelling en lay-out voor Els.' },
  17: { datum: '2026-11-18', start: '09:00', einde: '17:00', taken: 'Rest van de goodiebags naar de tussenkelder gebracht; landingspagina\'s en brochures van de masters nagekeken op spelling en lay-out voor Els en Gwen.' },
  18: { datum: '2026-11-23', start: '09:00', einde: '17:00', taken: 'Eerste analyse van de website gemaakt voor Els en Gwen; naamkaartjes uit de plastic houders gehaald voor Margo; goodiebags gevuld voor Els; brochures afgedrukt en in kaftjes gestoken; jobs en bedrijven aan contacten toegevoegd in Odoo voor Tanée.' },
  19: { datum: '2026-11-24', start: '09:00', einde: '17:00', taken: 'Gewerkt in Odoo voor Tanée; Excel met LinkedIn-posts verbeterd voor Margo; maandelijkse krantje met persclippings van AMS gemaakt voor Tanée; kleine taken voor Gwen, zoals goede foto\'s kiezen.' },
  20: { datum: '2026-11-25', start: '09:00', einde: '17:00', taken: 'Foto\'s gekozen voor Gwen; naamkaartjes opgehaald in de Begijnenstraat, in de badges gestoken en alfabetisch gesorteerd voor Margo; leverancier gebeld over een ontbrekend item uit de goodiebags voor Els; Rilke geholpen met het klaarzetten voor de openhouse.' },
  21: { datum: '2026-11-30', start: '09:00', einde: '17:00', taken: 'Overzicht van de mailflow gemaakt; visuals opgezocht en in Canva in elkaar gestoken met Gwen.' },
  22: { datum: '2026-12-01', start: '09:00', einde: '17:00', taken: 'Visuals gemaakt voor Gwen; eindevaluatie met Stéphanie en mevrouw Pairon; klachtenmail geschreven voor Els over de fluostiften uit de goodiebags die niet werkten.' },
  23: { datum: '2026-12-02', start: '09:00', einde: '17:00', taken: 'Verder gewerkt aan de visuals voor Gwen en ze in verschillende formaten gezet; bij Luc van ICT nagevraagd wat er met mijn AMS-pc gebeurt en de documenten in de online map gezet voor de marketeers; lokaal 110 leeggemaakt en de overgebleven spullen van de goodiebags opgeruimd voor Tanée.' },
};

async function redis(...cmds) {
  if (!URL_ || !TOKEN) throw new Error('Database niet gekoppeld');
  const r = await fetch(URL_ + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error('Database-fout ' + r.status);
  return (await r.json()).map((x) => x.result);
}

const visitor = (req) => {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'onbekend';
  return crypto.createHash('sha256').update('ah-salt:' + ip).digest('hex').slice(0, 24);
};
const fid = (i) => 'd' + String(i).padStart(2, '0');
const complete = (d) => d && d.datum && d.start && d.einde && String(d.taken).trim();

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}

async function allDays() {
  const [flat] = await redis(['HGETALL', KEY]);
  const sigs = {};
  for (let k = 0; k + 1 < (flat || []).length; k += 2) {
    try { sigs[flat[k]] = JSON.parse(flat[k + 1]); } catch { /* overslaan */ }
  }
  return Array.from({ length: N }, (_, i) => {
    const d = DAYS[i] || { datum: '', start: '', einde: '', taken: '' };
    const s = sigs[fid(i)] || {};
    return { ...d, sig: s.sig || null, sigAt: s.sigAt || null };
  });
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') return res.status(200).json({ days: await allDays() });
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ error: 'Methode niet toegestaan' });
    }

    const v = visitor(req);
    const [count] = await redis(['INCR', 'stagerate:' + v], ['EXPIRE', 'stagerate:' + v, '600', 'NX']);
    if (count > 40) return res.status(429).json({ error: 'Even geduld. Probeer het over enkele minuten opnieuw.' });

    const b = await readBody(req);
    const i = b.i;
    if (!Number.isInteger(i) || i < 0 || i >= N) return res.status(400).json({ error: 'Ongeldige dag' });

    if (b.action === 'sign') {
      if (!complete(DAYS[i])) return res.status(400).json({ error: 'Deze dag is nog niet ingevuld.' });
      const sig = String(b.sig || '');
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(sig) || sig.length > 120000) return res.status(400).json({ error: 'De handtekening kon niet bewaard worden.' });
      const [ok] = await redis(['HSETNX', KEY, fid(i), JSON.stringify({ sig, sigAt: new Date().toISOString() })]);
      if (!ok) return res.status(409).json({ error: 'Deze dag is al ondertekend.' });
    } else if (b.action === 'unsign') {
      // Een handtekening kan niet meer ingetrokken worden (op vraag van Alexander, 17/11/2026).
      return res.status(403).json({ error: 'Een handtekening kan niet meer ingetrokken worden.' });
    } else {
      return res.status(400).json({ error: 'Onbekende actie' });
    }
    return res.status(200).json({ days: await allDays() });
  } catch (e) {
    return res.status(500).json({ error: 'Er ging iets mis. Probeer het later opnieuw.' });
  }
};
