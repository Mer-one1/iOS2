import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DEFAULT_SERVER_INPUT, normalizeServerBaseUrl } from '../models/ilicosModels';
import { Colors } from '../theme/colors';

const IL_LOGO = require('../../assets/ilicos-logo.png');

interface ServerSetupScreenProps {
  initialUrl: string;
  isChecking: boolean;
  errorMessage: string | null;
  onClearError: () => void;
  onVerifyAndConnect: (rawUrl: string) => void;
}

export const ServerSetupScreen: React.FC<ServerSetupScreenProps> = ({
  initialUrl,
  isChecking,
  errorMessage,
  onClearError,
  onVerifyAndConnect,
}) => {
  const [serverUrlInput, setServerUrlInput] = useState(
    initialUrl.trim() || 'ilicos.ai.studio'
  );

  useEffect(() => {
    setServerUrlInput(initialUrl.trim() || 'ilicos.ai.studio');
  }, [initialUrl]);

  const normalizedPreview = useMemo(
    () => normalizeServerBaseUrl(serverUrlInput),
    [serverUrlInput]
  );

  const hasServerHostInput = useMemo(() => {
    const trimmed = serverUrlInput.trim().toLowerCase();
    return Boolean(trimmed && trimmed !== 'http://' && trimmed !== 'https://');
  }, [serverUrlInput]);

  return (
    <LinearGradient
      colors={[Colors.background, 'rgba(234, 245, 220, 0.45)']}
      style={styles.flex}
    >
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.scrollCenter}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.container}>
              <Image source={IL_LOGO} style={styles.logo} resizeMode="contain" />

              <Text style={styles.title}>Configuration du serveur</Text>
              <Text style={styles.subtitle}>
                Connectez votre application à l&apos;instance ilicosCloud de votre résidence
                avant de vous identifier.
              </Text>

              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <MaterialIcons name="dns" size={20} color={Colors.ilicGreenDark} />
                  <Text style={styles.cardTitle}>Adresse du serveur ilicosCloud</Text>
                </View>

                <View style={styles.inputBox}>
                  <MaterialIcons
                    name="link"
                    size={20}
                    color={Colors.textSecondary}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    value={serverUrlInput}
                    onChangeText={(txt) => {
                      setServerUrlInput(txt);
                      if (errorMessage) onClearError();
                    }}
                    placeholder={DEFAULT_SERVER_INPUT}
                    placeholderTextColor={Colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    returnKeyType="done"
                    editable={!isChecking}
                    onSubmitEditing={() => {
                      if (!isChecking && hasServerHostInput) {
                        onVerifyAndConnect(serverUrlInput);
                      }
                    }}
                    style={styles.textInput}
                  />
                </View>

                <Text style={styles.helperText}>
                  Exemple : {DEFAULT_SERVER_INPUT} ou https://domaine.com/Cloud
                </Text>

                {normalizedPreview && serverUrlInput.trim().length > 0 && (
                  <View style={styles.previewBadge}>
                    <Text style={styles.previewBadgeText}>
                      URL normalisée : {normalizedPreview}
                    </Text>
                  </View>
                )}

                {errorMessage && (
                  <View style={styles.errorBox}>
                    <MaterialIcons
                      name="error-outline"
                      size={20}
                      color={Colors.statusOffline}
                    />
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  </View>
                )}

                <Pressable
                  onPress={() => onVerifyAndConnect(serverUrlInput)}
                  disabled={isChecking || !hasServerHostInput}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    (isChecking || !hasServerHostInput) && styles.buttonDisabled,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  {isChecking ? (
                    <View style={styles.buttonInner}>
                      <ActivityIndicator color={Colors.white} size="small" />
                      <Text style={styles.primaryButtonText}>
                        Vérification du serveur...
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.buttonInner}>
                      <MaterialIcons name="cloud-done" size={20} color={Colors.white} />
                      <Text style={styles.primaryButtonText}>Connecter et vérifier</Text>
                    </View>
                  )}
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

interface ServerUrlEditorModalProps {
  visible: boolean;
  currentUrl: string;
  isSignedIn: boolean;
  isChecking: boolean;
  errorMessage: string | null;
  onClearError: () => void;
  onDismiss: () => void;
  onVerifyAndSave: (rawUrl: string) => void;
}

export const ServerUrlEditorModal: React.FC<ServerUrlEditorModalProps> = ({
  visible,
  currentUrl,
  isSignedIn,
  isChecking,
  errorMessage,
  onClearError,
  onDismiss,
  onVerifyAndSave,
}) => {
  const [draftUrl, setDraftUrl] = useState(currentUrl.trim() || 'ilicos.ai.studio');

  useEffect(() => {
    if (visible) {
      setDraftUrl(currentUrl.trim() || 'ilicos.ai.studio');
    }
  }, [visible, currentUrl]);

  const hasDraftHostInput = useMemo(() => {
    const trimmed = draftUrl.trim().toLowerCase();
    return Boolean(trimmed && trimmed !== 'http://' && trimmed !== 'https://');
  }, [draftUrl]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isChecking) onDismiss();
      }}
    >
      <View style={styles.modalBackdrop}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalCardWrapper}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Serveur ilicosCloud</Text>
            <Text style={styles.modalBody}>
              Saisissez la nouvelle adresse du serveur. Une vérification (/api/mobile/ping)
              sera effectuée avant l&apos;enregistrement.
            </Text>

            {isSignedIn && (
              <View style={styles.warningBox}>
                <Text style={styles.warningBoxText}>
                  Attention : changer de serveur déconnectera votre session actuelle.
                </Text>
              </View>
            )}

            <View style={styles.inputBox}>
              <TextInput
                value={draftUrl}
                onChangeText={(txt) => {
                  setDraftUrl(txt);
                  if (errorMessage) onClearError();
                }}
                placeholder={DEFAULT_SERVER_INPUT}
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                returnKeyType="done"
                editable={!isChecking}
                style={styles.textInput}
              />
            </View>

            {errorMessage && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}

            <View style={styles.modalActions}>
              <Pressable
                onPress={onDismiss}
                disabled={isChecking}
                style={({ pressed }) => [
                  styles.outlinedButton,
                  { flex: 1 },
                  pressed && styles.buttonPressed,
                ]}
              >
                <Text style={styles.outlinedButtonText}>Annuler</Text>
              </Pressable>

              <Pressable
                onPress={() => onVerifyAndSave(draftUrl)}
                disabled={isChecking || !hasDraftHostInput}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { flex: 1.2 },
                  (isChecking || !hasDraftHostInput) && styles.buttonDisabled,
                  pressed && styles.buttonPressed,
                ]}
              >
                {isChecking ? (
                  <ActivityIndicator color={Colors.white} size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Vérifier</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  container: {
    width: '100%',
    maxWidth: 520,
    alignItems: 'center',
  },
  logo: {
    width: 220,
    height: 80,
    marginBottom: 18,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 24,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    minHeight: 50,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.textPrimary,
    paddingVertical: 12,
  },
  helperText: {
    fontSize: 11,
    lineHeight: 16,
    color: Colors.textSecondary,
  },
  previewBadge: {
    backgroundColor: 'rgba(234, 245, 220, 0.7)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  previewBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.ilicGreenDark,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.errorContainer,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(229, 62, 62, 0.45)',
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: Colors.onErrorContainer,
  },
  primaryButton: {
    backgroundColor: Colors.ilicGreenPrimary,
    borderRadius: 14,
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCardWrapper: {
    width: '100%',
    maxWidth: 460,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  modalBody: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textSecondary,
  },
  warningBox: {
    backgroundColor: Colors.doorOrangeLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(230, 126, 34, 0.4)',
    padding: 10,
  },
  warningBoxText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.doorOrange,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  outlinedButton: {
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: 12,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  outlinedButtonText: {
    color: Colors.textPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
});
