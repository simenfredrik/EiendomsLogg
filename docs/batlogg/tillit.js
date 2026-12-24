// Båtlogg: felles visning av tillitsinformasjon (brukes av appen og serviceheftet).

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kort = (d) => d ? new Date(String(d).length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const dag = (d) => String(d).slice(0, 10);
export const orgnrVis = (n) => n ? String(n).replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : '';

// Oppføringer der motortimene er lavere enn i en tidligere oppføring.
export function motortimeAvvik(jobber) {
  const med = jobber.filter((j) => j.motortimer != null);
  return new Set(med.filter((j) => med.some((k) => k.dato < j.dato && k.motortimer > j.motortimer)));
}

// Hvor mange dager etter utført dato oppføringen ble lagt inn.
export function dagerEtter(j) {
  if (!j.opprettet) return 0;
  return Math.round((Date.parse(dag(j.opprettet) + 'T12:00:00') - Date.parse(j.dato + 'T12:00:00')) / 86400000);
}

// Høyeste motortimer registrert på eller før en dato (for advarsel i skjema).
export function hoyesteTimerFor(jobber, dato) {
  return jobber.filter((j) => j.motortimer != null && j.dato <= dato).reduce((m, j) => Math.max(m, j.motortimer), -1);
}

export function kildeMerke(j) {
  if (j.kilde === 'eier') return '<span class="merke gra">Oppgitt av eier</span>';
  const navn = esc(j.verksted_navn || 'verksted');
  if (j.verifisert) {
    const tittel = `Verifisert i Enhetsregisteret: ${j.brreg_navn || ''}, org.nr ${orgnrVis(j.orgnr)}`;
    return `<span class="merke teal" title="${esc(tittel)}">✓ Utført av ${navn}</span>`;
  }
  return `<span class="merke oransje" title="Verkstedet har ikke bekreftet org.nr">Utført av ${navn} · ikke verifisert</span>`;
}

// Merker og detaljer under en oppføring: kilde, når den ble ført inn, avvik og tidligere versjoner.
export function tillitLinje(j, avvik) {
  const deler = [kildeMerke(j)];
  const etter = dagerEtter(j);
  if (j.opprettet) deler.push(`<span class="meta">Ført inn ${kort(dag(j.opprettet))}</span>`);
  if (etter > 14) deler.push(`<span class="merke oransje" title="Ført inn ${etter} dager etter at jobben skal være utført">Ført i etterkant</span>`);
  if (avvik && avvik.has(j)) deler.push('<span class="merke rod" title="Motortimene er lavere enn i en tidligere oppføring">Motortimer stemmer ikke</span>');
  return deler.join('');
}

export function versjonerHtml(j) {
  if (!j.endret) return '';
  const v = j.versjoner || [];
  if (!v.length) return `<p class="meta" style="margin:6px 0 0">Rettet ${kort(j.endret)}</p>`;
  return `<details class="versjoner"><summary>Rettet ${kort(j.endret)} – se tidligere ${v.length === 1 ? 'versjon' : v.length + ' versjoner'}</summary>
    ${v.slice().reverse().map((x) => `<div class="versjon"><div class="meta">${kort(x.gjeldende_fra) === kort(x.erstattet) ? `Slik sto det før rettingen ${kort(x.erstattet)}:` : `Slik sto det fra ${kort(x.gjeldende_fra)} til ${kort(x.erstattet)}:`}</div>
      <div><s>${esc(x.tittel)}</s> · ${kort(x.dato)}${x.motortimer != null ? ' · ' + esc(x.motortimer) + ' t' : ''}</div>
      ${x.beskrivelse ? `<div style="white-space:pre-line;color:var(--muted)">${esc(x.beskrivelse)}</div>` : ''}</div>`).join('')}
  </details>`;
}
