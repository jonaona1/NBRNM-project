import { View } from 'react-native';
import { useI18n } from '../lib/i18n';
import { Badge, Body, C, Card, H2, Label, R } from './kit';
import { Text } from './text';

/** Top card of every offer: logo, full bank name, a pill with the rate type. */
export const BankHead = ({ bank, pill }: { bank: string; pill: string }) => (
  <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
    <Badge bank={bank} size={56} />
    <View style={{ flex: 1, gap: 6 }}>
      <H2>{bank}</H2>
      <View style={{ alignSelf: 'flex-start', backgroundColor: C.muted, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 4 }}>
        <Text style={{ color: C.navy700, fontSize: 13, fontWeight: '600' }}>{pill}</Text>
      </View>
    </View>
  </Card>
);

/** The bank's own text, in full. In Albanian or English it is labelled as the Macedonian original, not machine-translated. */
export const BankText = ({ text }: { text?: string | null }) => {
  const { t, lang } = useI18n();
  if (!text) return null;
  return (
    <Card>
      <H2>{t('moreInfo')}</H2>
      {lang !== 'mk' && <View style={{ alignSelf: 'flex-start', backgroundColor: C.muted, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 4 }}><Label>{t('originalText')}</Label></View>}
      <Body>{text}</Body>
    </Card>
  );
};
