import { useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui';
import { useStore } from '@/lib/store';
import { colors, font, touch, type } from '@/lib/theme';

export function SignIn() {
  const signIn = useStore((s) => s.signIn);
  const signUp = useStore((s) => s.signUp);

  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      if (mode === 'signUp') {
        if (!name.trim()) throw new Error('Please enter your name.');
        await signUp(name, email.trim(), password);
      } else {
        await signIn(email.trim(), password);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
      setBusy(false);
    }
  };

  const complete = email.trim().length > 3 && password.length >= 6;

  return (
    <SafeAreaView style={styles.safe}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <KeyboardAvoidingView
          style={styles.center}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Image
            source={require('../../assets/images/logo-mark.png')}
            style={styles.mark}
            resizeMode="contain"
          />
          <Text style={styles.title}>PoolProof</Text>
          <Text style={styles.tagline}>Proof of service, delivered.</Text>

          <View style={styles.form}>
            {mode === 'signUp' && (
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={colors.secondary}
                selectionColor={colors.accent}
                autoCorrect={false}
              />
            )}
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              placeholderTextColor={colors.secondary}
              selectionColor={colors.accent}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor={colors.secondary}
              selectionColor={colors.accent}
              secureTextEntry
            />
            {error != null && <Text style={styles.error}>{error}</Text>}

            <PrimaryButton
              label={busy ? 'One moment…' : mode === 'signUp' ? 'Create account' : 'Sign in'}
              onPress={submit}
              disabled={!complete || busy}
            />

            <Pressable
              onPress={() => {
                setMode(mode === 'signIn' ? 'signUp' : 'signIn');
                setError(undefined);
              }}
              hitSlop={8}
            >
              <Text style={styles.switchMode}>
                {mode === 'signIn' ? 'New here? Create an account' : 'Have an account? Sign in'}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
    paddingHorizontal: 22,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    width: 64,
    height: 64,
    marginBottom: 14,
  },
  title: {
    fontFamily: font.serif,
    fontSize: 36,
    color: colors.ink,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 15,
    color: colors.secondary,
    marginTop: 8,
    textAlign: 'center',
  },
  form: {
    alignSelf: 'stretch',
    marginTop: 36,
    gap: 14,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: touch.radius,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    color: colors.ink,
    textAlign: 'center',
  },
  error: {
    fontSize: 15,
    color: colors.accent,
    textAlign: 'center',
  },
  switchMode: {
    fontSize: 15,
    color: colors.accent,
    textAlign: 'center',
    paddingVertical: 8,
  },
});
