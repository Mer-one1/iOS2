import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { Colors } from '../theme/colors';

interface ChangePasswordModalProps {
  visible: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  successMessage: string | null;
  onClearError: () => void;
  onSubmit: (currentPw: string, newPw: string, confirmPw: string) => void;
  onDismiss: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  visible,
  isSubmitting,
  errorMessage,
  successMessage,
  onClearError,
  onSubmit,
  onDismiss,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (visible) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [visible]);

  const tooShort = newPassword.length > 0 && newPassword.length < 4;
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const canSubmit =
    !isSubmitting &&
    currentPassword.length > 0 &&
    newPassword.length >= 4 &&
    newPassword === confirmPassword;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isSubmitting) onDismiss();
      }}
    >
      <View style={styles.backdrop}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.cardWrapper}
        >
          <View style={styles.card}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <View style={styles.headerRow}>
                <MaterialIcons name="vpn-key" size={22} color={Colors.ilicGreenDark} />
                <Text style={styles.title}>Changer le mot de passe</Text>
              </View>

              {successMessage ? (
                <View style={styles.successBlock}>
                  <View style={styles.successBox}>
                    <MaterialIcons
                      name="check-circle"
                      size={22}
                      color={Colors.statusOnline}
                    />
                    <Text style={styles.successText}>{successMessage}</Text>
                  </View>
                  <Pressable onPress={onDismiss} style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>Fermer</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.formStack}>
                  <Text style={styles.helperText}>
                    Saisissez votre mot de passe actuel puis choisissez un nouveau mot de
                    passe personnel (4 caractères minimum).
                  </Text>

                  <PasswordField
                    label="Mot de passe actuel"
                    value={currentPassword}
                    show={showCurrent}
                    onToggleShow={() => setShowCurrent((p) => !p)}
                    onChange={(v) => {
                      setCurrentPassword(v);
                      if (errorMessage) onClearError();
                    }}
                    editable={!isSubmitting}
                  />

                  <PasswordField
                    label="Nouveau mot de passe"
                    value={newPassword}
                    show={showNew}
                    onToggleShow={() => setShowNew((p) => !p)}
                    onChange={(v) => {
                      setNewPassword(v);
                      if (errorMessage) onClearError();
                    }}
                    editable={!isSubmitting}
                    errorHint={tooShort ? 'Minimum 4 caractères' : undefined}
                  />

                  <PasswordField
                    label="Confirmer le nouveau mot de passe"
                    value={confirmPassword}
                    show={showConfirm}
                    onToggleShow={() => setShowConfirm((p) => !p)}
                    onChange={(v) => {
                      setConfirmPassword(v);
                      if (errorMessage) onClearError();
                    }}
                    editable={!isSubmitting}
                    errorHint={
                      mismatch ? 'Les mots de passe ne correspondent pas' : undefined
                    }
                  />

                  {errorMessage && (
                    <View style={styles.errorBox}>
                      <MaterialIcons
                        name="error-outline"
                        size={18}
                        color={Colors.statusOffline}
                      />
                      <Text style={styles.errorText}>{errorMessage}</Text>
                    </View>
                  )}

                  <View style={styles.actionsRow}>
                    <Pressable
                      onPress={onDismiss}
                      disabled={isSubmitting}
                      style={[styles.outlinedBtn, { flex: 1 }]}
                    >
                      <Text style={styles.outlinedBtnText}>Annuler</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        onSubmit(currentPassword, newPassword, confirmPassword)
                      }
                      disabled={!canSubmit}
                      style={[
                        styles.primaryBtn,
                        { flex: 1.3 },
                        !canSubmit && { opacity: 0.45 },
                      ]}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator color={Colors.white} size="small" />
                      ) : (
                        <Text style={styles.primaryBtnText}>Enregistrer</Text>
                      )}
                    </Pressable>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const PasswordField: React.FC<{
  label: string;
  value: string;
  show: boolean;
  editable: boolean;
  errorHint?: string;
  onToggleShow: () => void;
  onChange: (val: string) => void;
}> = ({ label, value, show, editable, errorHint, onToggleShow, onChange }) => (
  <View style={{ gap: 4 }}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View
      style={[
        styles.inputBox,
        errorHint ? { borderColor: Colors.statusOffline } : undefined,
      ]}
    >
      <MaterialIcons
        name="lock"
        size={18}
        color={Colors.textSecondary}
        style={{ marginRight: 8 }}
      />
      <TextInput
        value={value}
        onChangeText={onChange}
        secureTextEntry={!show}
        autoCapitalize="none"
        autoCorrect={false}
        editable={editable}
        style={styles.textInput}
      />
      <Pressable onPress={onToggleShow} style={styles.eyeBtn}>
        <MaterialIcons
          name={show ? 'visibility-off' : 'visibility'}
          size={20}
          color={Colors.textSecondary}
        />
      </Pressable>
    </View>
    {errorHint && <Text style={styles.fieldHintError}>{errorHint}</Text>}
  </View>
);

export const MustChangePasswordPromptModal: React.FC<{
  visible: boolean;
  onChangeNowClick: () => void;
  onLaterClick: () => void;
}> = ({ visible, onChangeNowClick, onLaterClick }) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    onRequestClose={onLaterClick}
  >
    <View style={styles.backdrop}>
      <View style={styles.promptCard}>
        <MaterialIcons name="security" size={34} color={Colors.doorOrange} />
        <Text style={styles.promptTitle}>Sécurisez votre compte</Text>
        <Text style={styles.promptBody}>
          Pour votre sécurité, nous vous recommandons de remplacer votre mot de passe
          provisoire par un mot de passe personnel dès maintenant.
        </Text>
        <View style={styles.promptActions}>
          <Pressable onPress={onLaterClick} style={styles.laterBtn}>
            <Text style={styles.laterBtnText}>Plus tard</Text>
          </Pressable>
          <Pressable onPress={onChangeNowClick} style={styles.nowBtn}>
            <Text style={styles.primaryBtnText}>Changer maintenant</Text>
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  cardWrapper: {
    width: '100%',
    maxWidth: 440,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 20,
    maxHeight: '88%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  formStack: {
    gap: 12,
  },
  helperText: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textSecondary,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: 14,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.textPrimary,
    paddingVertical: 10,
  },
  eyeBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fieldHintError: {
    fontSize: 11,
    color: Colors.statusOffline,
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
  successBlock: {
    gap: 14,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.ilicGreenLight,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(120, 190, 32, 0.5)',
    padding: 14,
  },
  successText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.ilicGreenDark,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  outlinedBtn: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outlinedBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: Colors.ilicGreenPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.white,
  },
  promptCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  promptTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  promptBody: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  promptActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
  laterBtn: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  laterBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  nowBtn: {
    flex: 1.5,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: Colors.ilicGreenPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
});
