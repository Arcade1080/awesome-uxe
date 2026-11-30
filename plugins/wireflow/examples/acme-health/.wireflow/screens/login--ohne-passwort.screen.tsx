import { Page, AppBar, Heading, Text, TextField, Spacer, Button } from '@acme/ui';
import { flow } from '@wireflow/runtime';
import type { Anmeldung } from '../fixtures/termin';

export function AnmeldenScreen({ email }: Anmeldung) {
  return (
    <Page data-wf="page" padding="space.4" gap="space.3">
      <AppBar data-wf="ab" title="Anmelden" onBack={flow.back} />
      <Heading data-wf="h" level={1}>Fast geschafft</Heading>
      <Text data-wf="tx" tone="muted">Damit die Praxis Ihnen den Termin zuordnen kann, brauchen wir Ihre E-Mail-Adresse.</Text>
      <TextField data-wf="f_mail" label="E-Mail" type="email" placeholder="name@beispiel.de" defaultValue={email} />
      <Text data-wf="tx_link" tone="muted" icon="info">Kein Passwort nötig – wir schicken Ihnen einen Anmeldelink. Ihr gewählter Termin bleibt so lange reserviert.</Text>
      <Spacer data-wf="spacer" />
      <Button data-wf="btn_login" variant="primary" size="lg" onPress={flow.trigger('btn_login')}>Anmeldelink senden</Button>
      <Button data-wf="btn_gast" variant="secondary" size="lg" onPress={flow.trigger('btn_gast')}>Ohne Konto weiter</Button>
    </Page>
  );
}
