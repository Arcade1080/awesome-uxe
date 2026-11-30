import { Page, AppBar, Heading, Text, Card, Avatar, ChipGroup, Alert, Button } from '@acme/ui';
import { flow } from '@wireflow/runtime';
import type { Ergebnisse } from '../fixtures/termin';

export function ErgebnisseScreen({ ort, anzahl, praxen, fehler, offline }: Ergebnisse) {
  if (!fehler) {
    return (
      <Page data-wf="page" padding="space.4" gap="space.3">
        <AppBar data-wf="ab" title="Dermatologie" subtitle={`${ort} · diese Woche`} onBack={flow.back} />
        {offline && <Alert data-wf="al_offline" tone="info" title={offline.titel}>{offline.text}</Alert>}
        <Text data-wf="tx_frueh" icon="clock" tone="muted">Frühester freier Termin</Text>
        <Heading data-wf="h_termin" level={1}>{praxen[0].naechster}</Heading>
        <Card data-wf="card_klein" title={praxen[0].name} subtitle={praxen[0].fach} meta={praxen[0].bewertung} badge="Frühester Termin" media={<Avatar initials={praxen[0].kuerzel} />} onPress={flow.trigger('card_klein')} />
        <Heading data-wf="h_spaeter" level={2}>Lieber an einem anderen Tag?</Heading>
        <ChipGroup data-wf="ch_tag" label="Tag" options={['Heute', 'Morgen', 'Mi', 'Do', 'Fr']} defaultValue="Heute" />
        <Text data-wf="tx_n" tone="muted">{`${anzahl - 1} weitere Praxen mit freien Terminen`}</Text>
        <Card data-wf="card_park" title={praxen[1].naechster} subtitle={praxen[1].name} meta={praxen[1].fach} media={<Avatar initials={praxen[1].kuerzel} />} />
        <Card data-wf="card_weber" title={praxen[2].naechster} subtitle={praxen[2].name} meta={praxen[2].fach} media={<Avatar initials={praxen[2].kuerzel} />} />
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
