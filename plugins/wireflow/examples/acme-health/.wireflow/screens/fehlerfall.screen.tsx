import { Page, AppBar, Card, TextField, Select } from '@acme/ui';

export function FehlerfallScreen() {
  return (
    <Page data-wf="page_1">
      <AppBar data-wf="appbar_1" title="Titel" subtitle="Bling blow" />
      <Card data-wf="card_1" title="Neue Karte" subtitle="Untertitel" />
      <TextField data-wf="textfield_1" label="Neues Feld" />
      <Select data-wf="select_1" label="Auswahl" value="Bitte wählen" />
      <Card data-wf="card_2" title="Neue Karte" subtitle="Untertitel" />
      <Card data-wf="card_3" title="Neue Karte" subtitle="Untertitel" />
    </Page>
  );
}
