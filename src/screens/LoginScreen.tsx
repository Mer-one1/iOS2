import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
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
import { Colors } from '../theme/colors';

const IL_LOGO = require('../../assets/ilicos-logo.png');

interface LoginScreenProps {
  serverBaseUrl: string;
  initialUsername: string;
  initialPassword: string;
  initialRememberCredentials: boolean;
  isLoggingIn: boolean;
  errorMessage: string | null;
  sessionExpiredMessage: string | null;
  sessionReplacedAlert: boolean;
  onDismissSessionReplacedAlert: () => void;
  onClearError: () => void;
  onChangeServerClick: () => void;
  onLoginSubmit: (username: string, password: string, rememberCredentials: boolean) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  serverBaseUrl,
  initialUsername,
  initialPassword,
  initialRememberCredentials,
  isLoggingIn,
  errorMessage,
  sessionExpiredMessage,
  sessionReplacedAlert,
  onDismissSessionReplacedAlert,
  onClearError,
  onChangeServerClick,
  onLoginSubmit,
}) => {
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState(initialPassword);
  const [rememberCredentials, setRememberCredentials] = useState(
    initialRememberCredentials
  );
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setUsername(initialUsername);
  }, [initialUsername]);

  useEffect(() => {
    setPassword(initialPassword);
  }, [initialPassword]);

  useEffect(() => {
    setRememberCredentials(initialRememberCredentials);
  }, [initialRememberCredentials]);

  const canSubmit = !isLoggingIn && username.trim().length > 0 && password.length > 0;

  return (
    <LinearGradient
      colors={[Colors.background, 'rgba(234, 245, 220, 0.4)']}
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
              {/* Active Server Banner */}
              <View style={styles.serverBanner}>
                <MaterialIcons name="dns" size={18} color={Colors.ilicGreenDark} />
                <View style={styles.serverInfoCol}>
                  <Text style={styles.serverBannerLabel}>Serveur connecté</Text>
                  <Text style={styles.serverBannerUrl} numberOfLines={1}>
                    {serverBaseUrl}
                  </Text>
                </View>
                <Pressable
                  onPress={onChangeServerClick}
                  disabled={isLoggingIn}
                  style={styles.changeServerBtn}
                >
                  <Text style={styles.changeServerText}>Changer de serveur</Text>
                </Pressable>
              </View>

              <Image source={IL_LOGO} style={styles.logo} resizeMode="contain" />

              <Text style={styles.title}>Connexion Résident</Text>
              <Text style={styles.subtitle}>
                Accédez à votre interphone, vos accès et vos charges de copropriété
              </Text>

              {sessionExpiredMessage && (
                <View style={styles.expiredBanner}>
                  <Text style={styles.expiredBannerText}>{sessionExpiredMessage}</Text>
                </View>
              )}

              <View style={styles.card}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Email ou Nom complet</Text>
                  <View style={styles.inputBox}>
                    <MaterialIcons
                      name="person"
                      size={20}
                      color={Colors.textSecondary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      value={username}
                      onChangeText={(txt) => {
                        setUsername(txt);
                        if (errorMessage || sessionExpiredMessage) onClearError();
                      }}
                      placeholder="Ex : ANES TABET AOUL ou email"
                      placeholderTextColor={Colors.textMuted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      returnKeyType="next"
                      editable={!isLoggingIn}
                      style={styles.textInput}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Mot de passe</Text>
                  <View style={styles.inputBox}>
                    <MaterialIcons
                      name="lock"
                      size={20}
                      color={Colors.textSecondary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      value={password}
                      onChangeText={(txt) => {
                        setPassword(txt);
                        if (errorMessage || sessionExpiredMessage) onClearError();
                      }}
                      placeholder="••••••••"
                      placeholderTextColor={Colors.textMuted}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="done"
                      editable={!isLoggingIn}
                      onSubmitEditing={() => {
                        if (canSubmit) {
                          onLoginSubmit(username, password, rememberCredentials);
                        }
                      }}
                      style={styles.textInput}
                    />
                    <Pressable
                      onPress={() => setShowPassword((prev) => !prev)}
                      accessibilityLabel={
                        showPassword
                          ? 'Masquer le mot de passe'
                          : 'Afficher le mot de passe'
                      }
                      style={styles.eyeBtn}
                    >
                      <MaterialIcons
                        name={showPassword ? 'visibility-off' : 'visibility'}
                        size={22}
                        color={Colors.textSecondary}
                      />
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  onPress={() => {
                    if (!isLoggingIn) setRememberCredentials((prev) => !prev);
                  }}
                  style={styles.rememberRow}
                >
                  <MaterialIcons
                    name={rememberCredentials ? 'check-box' : 'check-box-outline-blank'}
                    size={22}
                    color={
                      rememberCredentials ? Colors.ilicGreenPrimary : Colors.textSecondary
                    }
                  />
                  <Text style={styles.rememberText}>Mémoriser mes identifiants</Text>
                </Pressable>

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
                  onPress={() => onLoginSubmit(username, password, rememberCredentials)}
                  disabled={!canSubmit}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    !canSubmit && styles.buttonDisabled,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  {isLoggingIn ? (
                    <View style={styles.buttonInner}>
                      <ActivityIndicator color={Colors.white} size="small" />
                      <Text style={styles.primaryButtonText}>Connexion en cours...</Text>
                    </View>
                  ) : (
                    <View style={styles.buttonInner}>
                      <MaterialIcons name="login" size={20} color={Colors.white} />
                      <Text style={styles.primaryButtonText}>Se connecter</Text>
                    </View>
                  )}
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <Modal
        visible={sessionReplacedAlert}
        transparent
        animationType="fade"
        onRequestClose={onDismissSessionReplacedAlert}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.alertCard}>
            <MaterialIcons name="warning-amber" size={34} color={Colors.doorOrange} />
            <Text style={styles.alertTitle}>Session déconnectée</Text>
            <Text style={styles.alertBody}>
              {sessionExpiredMessage?.trim() ||
                'Vous avez été déconnecté car ce compte a été connecté sur un autre téléphone ou fermé par la gestion.'}
            </Text>
            <Pressable
              onPress={onDismissSessionReplacedAlert}
              style={styles.alertConfirmBtn}
            >
              <Text style={styles.primaryButtonText}>Compris</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  container: {
    width: '100%',
    maxWidth: 520,
    alignItems: 'center',
  },
  serverBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 6,
    marginBottom: 22,
  },
  serverInfoCol: {
    flex: 1,
    marginLeft: 8,
  },
  serverBannerLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  serverBannerUrl: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  changeServerBtn: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  changeServerText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ilicGreenDark,
  },
  logo: {
    width: 210,
    height: 74,
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 4,
    marginBottom: 20,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  expiredBanner: {
    width: '100%',
    backgroundColor: Colors.doorOrangeLight,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(230, 126, 34, 0.5)',
    padding: 12,
    marginBottom: 14,
  },
  expiredBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.doorOrange,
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
  fieldGroup: {
    gap: 6,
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
    paddingVertical: 10,
  },
  eyeBtn: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    gap: 8,
    paddingHorizontal: 4,
  },
  rememberText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textPrimary,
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
    padding: 24,
  },
  alertCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  alertBody: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  alertConfirmBtn: {
    marginTop: 4,
    backgroundColor: Colors.ilicGreenPrimary,
    borderRadius: 12,
    minHeight: 48,
    minWidth: 140,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
});
