import { Page, AppBar, Heading, TextField, Text, Select, ChipGroup, Spacer, Button } from '@acme/ui';
import { flow } from '@wireflow/runtime';
import type { Suche } from '../fixtures/termin';

export function SucheScreen({ fachrichtung, ort, versicherung, zeitraum }: Suche) {
  return (
    <Page data-wf="page" padding="space.4" gap="space.3">
      <AppBar data-wf="ab" title="Termin finden" />
      <Heading data-wf="h" level={1}>Freie Termine finden</Heading>
      <Select data-wf="s_vers" label="Versicherung" value={versicherung} options={['Gesetzlich versichert', 'Privat versichert']} />
      <ChipGroup data-wf="ch_zeit" label="Wann brauchen Sie den Termin?" options={zeitraum} defaultValue={zeitraum[0]} />
      <TextField data-wf="f_fach" label="Fachrichtung oder Beschwerde" placeholder="z. B. Hautausschlag" defaultValue={fachrichtung} icon="search" />
      <TextField data-wf="f_ort" label="Ort oder PLZ" defaultValue={ort} icon="pin" />
      <Spacer data-wf="spacer" />
      <Text data-wf="tx_zusage" tone="muted" icon="check">Sie sehen nur Praxen mit freien Terminen, die Ihre Versicherung annehmen.</Text>
      <Button data-wf="btn_suchen" variant="primary" size="lg" onPress={flow.trigger('btn_suchen')}>Ärzt:innen finden</Button>
    </Page>
  );
}
