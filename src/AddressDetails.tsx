import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Address } from './api';
import { validPin } from './deliveryLocation';

export type AddressDraft = Address & { city?: string; area?: string };
type Props = { draft: AddressDraft; onConfirm: (address: Address, save: boolean) => Promise<void> };

export default function AddressDetails({ draft, onConfirm }: Props) {
  const [fields, setFields] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const field = (name: 'label' | 'address' | 'city' | 'area' | 'pin', label: string, placeholder: string) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} value={fields[name] ?? ''} editable={!busy}
        onChangeText={value => { setFields(previous => ({ ...previous, [name]: value })); setError(''); }}
        placeholder={placeholder} placeholderTextColor="#65756c" style={styles.input}
        keyboardType={name === 'pin' ? 'number-pad' : 'default'} maxLength={name === 'pin' ? 6 : name === 'label' ? 40 : 300}/>
    </View>
  );

  async function submit(save: boolean) {
    const street = fields.address.trim();
    const pin = fields.pin.trim();
    if (!street || !validPin.test(pin)) {
      setError('Enter your house or building and street, plus a valid six-digit PIN code.');
      return;
    }
    const parts = [street];
    for (const part of [fields.area?.trim(), fields.city?.trim()]) {
      if (part && !parts.join(', ').toLowerCase().includes(part.toLowerCase())) parts.push(part);
    }
    const address = parts.join(', ');
    if (address.length > 300) { setError('Shorten your address to 300 characters or fewer.'); return; }
    setBusy(true);
    setError('');
    try {
      const sameLocation = pin === draft.pin && fields.city === draft.city && fields.area === draft.area;
      await onConfirm({ id: draft.id, label: fields.label.trim() || 'Delivery address', pin, address,
        coordinates: sameLocation ? draft.coordinates : undefined }, save);
    } catch (e) {
      Alert.alert('Could not save address', e instanceof Error ? e.message : 'Please try again.');
      setBusy(false);
    }
  }

  return <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Address details</Text>
        {draft.coordinates && <Text style={styles.hint}>Location pinned. Confirm the details before using this address.</Text>}
        {field('city', 'City', 'Enter your city')}
        {field('area', 'Area or locality', 'Enter your neighbourhood')}
        {field('address', 'Complete address', 'Flat, house, building and street')}
        {field('pin', 'PIN code', 'Six-digit PIN code')}
      </View>
      <View style={styles.card}>
        <Text style={styles.title}>Save as</Text>
        {field('label', 'Address label', 'Home, Work or Other')}
      </View>
      {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
    </ScrollView>
    <View style={styles.footer}>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => submit(true)} style={styles.primary}>
        <Text style={styles.primaryText}>{busy ? 'Saving…' : 'Save and use address'}</Text>
      </Pressable>
      {!draft.id && <Pressable accessibilityRole="button" disabled={busy} onPress={() => submit(false)} style={styles.secondary}>
        <Text style={styles.label}>Use without saving</Text>
      </Pressable>}
    </View>
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f0f4ed' },
  content: { padding: 16, gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 16, gap: 13 },
  title: { fontSize: 19, fontWeight: '800', color: '#183d30' },
  field: { gap: 5 },
  label: { fontSize: 14, fontWeight: '700', color: '#19523d' },
  hint: { color: '#52685b', lineHeight: 19 },
  input: { color: '#183d30', backgroundColor: '#f7faf6', borderWidth: 1, borderColor: '#d5e1d5', borderRadius: 12, minHeight: 47, paddingHorizontal: 12, fontSize: 16 },
  error: { color: '#a62727', fontWeight: '600' },
  footer: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10, backgroundColor: 'white', borderTopWidth: 1, borderColor: '#d5e1d5' },
  primary: { minHeight: 49, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#19523d' },
  primaryText: { color: 'white', fontWeight: '800', fontSize: 16 },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
