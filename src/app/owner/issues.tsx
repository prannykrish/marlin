import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SpeechBubble } from '@/components/speech-bubble';
import { Display, GhostButton, Sub, TopBar } from '@/components/ui';
import { photoSrc } from '@/lib/demo-photos';
import { fmtTime } from '@/lib/report-html';
import { useStore } from '@/lib/store';
import { colors, DIM, type } from '@/lib/theme';

// Every flag a tech raises lands here with the photo already attached.
// Problems stop dying in the truck; this list is tomorrow's quotes.

export default function IssuesInbox() {
  const day = useStore((s) => s.day);
  const setHandled = useStore((s) => s.setIssueHandled);

  const rows = day
    .flatMap((d) => d.issues.map((issue) => ({ issue, d })))
    .sort((a, b) =>
      a.issue.status === b.issue.status
        ? b.issue.createdAt.localeCompare(a.issue.createdAt)
        : a.issue.status === 'open' ? -1 : 1
    );
  const openCount = rows.filter((r) => r.issue.status === 'open').length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
      <TopBar />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.headerBlock}>
          <Display>Issues</Display>
          <Sub>
            {openCount === 0
              ? 'Nothing waiting on you.'
              : `${openCount} flagged in the field. Each one is a potential quote.`}
          </Sub>
        </View>

        {openCount > 0 && (
          <SpeechBubble tail="down" style={styles.bubble}>
            Marcus flagged this leaking filter mid-route, photo attached. Draft
            quote turns it into revenue. Then tap ⇄ for the customer’s side.
          </SpeechBubble>
        )}

        <View style={{ paddingHorizontal: 22, gap: 14 }}>
          {rows.length === 0 && <Text style={styles.empty}>No issues flagged today.</Text>}
          {rows.map(({ issue, d }) => (
            <View key={issue.id} style={[styles.card, issue.status === 'handled' && { opacity: DIM }]}>
              <View style={{ flexDirection: 'row', gap: 14 }}>
                {issue.photoUri ? (
                  <Image source={{ uri: photoSrc(issue.photoUri) }} style={styles.thumb} />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text style={styles.tag}>{issue.tag}</Text>
                  <Text style={styles.customer}>{d.customer.name}, {d.customer.address}</Text>
                  <Text style={styles.meta}>{fmtTime(issue.createdAt)}, {d.tech.name.split(' ')[0]}</Text>
                </View>
              </View>
              <Text style={styles.note}>{issue.note}</Text>
              {issue.status === 'open' ? (
                <View style={styles.actions}>
                  <View style={{ flex: 1 }}>
                    <GhostButton
                      label="Draft quote"
                      onPress={() =>
                        router.push({ pathname: '/owner/quote/[id]', params: { id: issue.id } })
                      }
                    />
                  </View>
                  <Pressable onPress={() => setHandled(issue.id)} style={styles.dismiss} hitSlop={8}>
                    <Text style={styles.dismissText}>Mark handled</Text>
                  </Pressable>
                </View>
              ) : (
                <Text style={styles.handled}>Handled</Text>
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 22 },
  bubble: { paddingHorizontal: 22, marginBottom: 16 },
  empty: { textAlign: 'center', color: colors.secondary, marginTop: 40, fontSize: type.body },
  card: {
    backgroundColor: colors.card, borderRadius: 14,
    borderWidth: 1, borderColor: colors.hairline, padding: 18,
  },
  thumb: { width: 64, height: 64, borderRadius: 10 },
  tag: { fontSize: 13, fontWeight: '600', color: colors.accent },
  customer: { fontSize: 16, fontWeight: '500', color: colors.ink, marginTop: 4 },
  meta: { fontSize: 13, color: colors.faint, marginTop: 3 },
  note: { fontSize: 14, color: colors.secondary, marginTop: 12, lineHeight: 20 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 },
  dismiss: { paddingVertical: 10 },
  dismissText: { fontSize: 15, color: colors.secondary },
  handled: { marginTop: 14, fontSize: 13, color: colors.secondary, fontWeight: '600' },
});
