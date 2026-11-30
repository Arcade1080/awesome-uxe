import { Page, AppBar, Heading, Text, ChipGroup, Card, Avatar, SummaryList, Alert, Button } from '@acme/ui';
import { flow } from '@wireflow/runtime';
import type { Ergebnisse } from '../fixtures/termin';

export function ErgebnisseScreen({ ort, anzahl, praxen, fehler, offline }: Ergebnisse) {
  if (!fehler) {
    return (
      <Page data-wf="page" padding="space.4" gap="space.3">
        <AppBar data-wf="ab" title="Dermatologie" subtitle={`${ort} · diese Woche`} onBack={flow.back} />
        {offline && <Alert data-wf="al_offline" tone="info" title={offline.titel}>{offline.text}</Alert>}
        <ChipGroup data-wf="ch_wichtig" label="Was ist Ihnen am wichtigsten?" options={['Schnell dran', 'Kurzer Weg', 'Gut bewertet']} defaultValue="Schnell dran" />
        <Heading data-wf="h_empf" level={1}>Unsere Empfehlung</Heading>
        <Card data-wf="card_klein" title={praxen[0].name} subtitle={praxen[0].fach} meta={praxen[0].bewertung} badge={praxen[0].naechster} media={<Avatar initials={praxen[0].kuerzel} />} onPress={flow.trigger('card_klein')} />
        <Text data-wf="tx_warum" icon="check">{`Frühester Termin unter ${anzahl} Praxen und am nächsten bei Ihnen.`}</Text>
        <Heading data-wf="h_alt" level={2}>Alternativen im Vergleich</Heading>
        <SummaryList data-wf="sl_vergleich" items={[[praxen[1].name, `${praxen[1].naechster} · ${praxen[1].fach.split(' · ')[1]}`], [praxen[2].name, `${praxen[2].naechster} · ${praxen[2].fach.split(' · ')[1]}`]]} />
        <Text data-wf="tx_karte" icon="pin" tone="muted">Alle Praxen auf der Karte zeigen</Text>
      </Page>
    );
  }
  return (
    <Page data-wf="page_fehler" padding="space.4" gap="space.3">
      <AppBar data-wf="ab_fehler" title="Dermatologie" subtitle={`${ort} · diese Woche`} onBack={flow.back} />
      <Alert data-wf="al_fehler" tone="danger" title={fehler.titel}>{fehler.text}</Alert>
      <Button data-wf="bt_erneut" variant="primary">Erneut versuchen</Button>
      <Button data-wf="bt_suche" variant="secondary" onPress={flow.back}>Suche ändern</Button>
    </Page>
  );
}
