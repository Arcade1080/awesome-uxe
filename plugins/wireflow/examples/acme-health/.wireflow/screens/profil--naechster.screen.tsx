import { Page, AppBar, Card, Avatar, ChipGroup, Spacer, Button } from '@acme/ui';
import { flow } from '@wireflow/runtime';
import type { TerminAuswahl } from '../fixtures/termin';

export function ProfilNaechsterScreen({ arzt, tage, zeiten }: TerminAuswahl) {
  return (
    <Page data-wf="page" padding="space.4" gap="space.3">
      <AppBar data-wf="ab" title="Termin wählen" onBack={flow.back} />
      <Card data-wf="card_arzt" title={arzt.name} subtitle={`${arzt.fach} · ${arzt.adresse}`} media={<Avatar initials={arzt.kuerzel} />} />
      <Card data-wf="card_next" title={`${tage[0]}, ${zeiten[0]}`} subtitle="Nächster freier Termin – ein Tipp reserviert ihn 5 Minuten." badge="schnell" />
      <ChipGroup data-wf="ch_uhr" label="Oder eine andere Uhrzeit" options={zeiten} defaultValue={zeiten[1]} />
      <Spacer data-wf="spacer" />
      <Button data-wf="btn_weiter" variant="primary" size="lg" onPress={flow.trigger('btn_weiter')}>Termin nehmen</Button>
    </Page>
  );
}
