import { Page, AppBar, Heading, TextField, Text, Select, ChipGroup, Spacer, Button } from '@acme/ui';
import { flow } from '@wireflow/runtime';
import type { Suche } from '../fixtures/termin';

export function SucheScreen({ fachrichtung, ort, versicherung, zeitraum }: Suche) {
  return (
    <Page data-wf="page" padding="space.4" gap="space.3">
      <AppBar data-wf="ab" title="Termin finden" />
      <Heading data-wf="h" level={1}>Was haben Sie?</Heading>
      <TextField data-wf="f_fach" label="Beschwerde oder Fachrichtung" placeholder="z. B. Hautausschlag" defaultValue={fachrichtung} icon="search" />
      <Text data-wf="tx_fach_hilfe" tone="muted" icon="info">Sie müssen die Fachrichtung nicht kennen – die Beschwerde genügt.</Text>
      <Heading data-wf="h_wo" level={2}>Wo und wann?</Heading>
      <TextField data-wf="f_ort" label="Ort oder PLZ" defaultValue={ort} icon="pin" />
      <ChipGroup data-wf="ch_zeit" label="Zeitraum" options={zeitraum} defaultValue={zeitraum[0]} />
      <Select data-wf="s_vers" label="Versicherung" value={versicherung} options={['Gesetzlich versichert', 'Privat versichert']} />
      <Spacer data-wf="spacer" />
      <Button data-wf="btn_suchen" variant="primary" size="lg" onPress={flow.trigger('btn_suchen')}>Ärzt:innen finden</Button>
    </Page>
  );
}
