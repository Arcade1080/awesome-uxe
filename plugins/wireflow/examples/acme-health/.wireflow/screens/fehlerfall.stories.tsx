import type { Meta, StoryObj } from '@storybook/react';
import { FehlerfallScreen } from './fehlerfall.screen';

const meta = { title: 'Termin buchen/fehlerfall', component: FehlerfallScreen } satisfies Meta<typeof FehlerfallScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {};
