import { Page, AppBar, Card, Avatar, ChipGroup, Text, Spacer, Button } from '@acme/ui';
import { flow } from '@wireflow/runtime';
import type { TerminAuswahl } from '../fixtures/termin';

export function ProfilFreiScreen({ arzt, zeiten }: TerminAuswahl) {
  return (
    <Page data-wf="page" padding="space.4" gap="space.3">
      <AppBar data-wf="ab" title="Termin wählen" onBack={flow.back} />
      <Card data-wf="card_arzt" title={arzt.name} subtitle={`${arzt.fach} · ${arzt.adresse}`} meta="Kassenpatient:innen willkommen" media={<Avatar initials={arzt.kuerzel} />} />
      <ChipGroup data-wf="ch_tag" label="Tag · freie Termine" options={['Mo 23. · 2 frei', 'Di 24. · belegt', 'Mi 25. · 3 frei', 'Do 26. · 2 frei']} defaultValue="Mi 25. · 3 frei" />
      <ChipGroup data-wf="ch_uhr" label="Uhrzeit" options={zeiten} defaultValue={zeiten[1]} />
      <Text data-wf="tx_res" tone="muted" icon="clock">Wir halten den Termin 5 Minuten für Sie frei.</Text>
      <Spacer data-wf="spacer" />
      <Button data-wf="btn_weiter" variant="primary" size="lg" onPress={flow.trigger('btn_weiter')}>Termin um 09:15 wählen</Button>
    </Page>
  );
}
