import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { SpeechBubble } from '@/components/speech-bubble';
import { TopBar } from '@/components/ui';
import { buildReportHtml } from '@/lib/report-html';
import { useJob } from '@/lib/store';
import { colors, font } from '@/lib/theme';

// The paper payoff: exactly what lands in the customer's inbox.
export default function ReportScreen() {
  const { id, sent } = useLocalSearchParams<{ id: string; sent?: string }>();
  const details = useJob(id);
  if (!details) return null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
      <TopBar onBack={() => router.back()} />
      <View style={styles.headerBlock}>
        <Text style={styles.title}>Customer report</Text>
        <Text style={styles.sub}>
          {sent === '1'
            ? `Emailed to ${details.customer.email}, generated automatically.`
            : `As received by ${details.customer.name}.`}
        </Text>
        {sent === '1' && (
          <SpeechBubble tail="up" align="right" style={styles.bubble}>
            This email is in the homeowner’s inbox right now. The crew typed
            nothing. Tap ⇄ above to see the owner’s side.
          </SpeechBubble>
        )}
      </View>
      <WebView
        originWhitelist={['*']}
        source={{ html: buildReportHtml(details) }}
        style={{ flex: 1, backgroundColor: '#EDF3F4' }}
        allowFileAccess
        allowFileAccessFromFileURLs
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: 22, paddingBottom: 14 },
  title: { fontFamily: font.serif, fontSize: 26, color: colors.ink },
  sub: { fontSize: 14, color: colors.secondary, marginTop: 5 },
  bubble: { marginTop: 14 },
});
