import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  displayRelationLabel,
  displayResidentFullName,
  displayResidentLotLabel,
  isIpDirectMode,
  isSipServerMode,
  ResidentDataResponse,
} from '../models/ilicosModels';
import { Colors } from '../theme/colors';

interface SettingsModalProps {
  visible: boolean;
  serverBaseUrl: string;
  residentData: ResidentDataResponse | null;
  isRefreshing: boolean;
  isNfcGrantedByServer: boolean;
  mustChangePassword: boolean;
  onChangeServerClick: () => void;
  onChangePasswordClick: () => void;
  onRefreshDataClick: () => void;
  onLogoutClick: () => void;
  onDismiss: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  serverBaseUrl,
  residentData,
  isRefreshing,
  isNfcGrantedByServer,
  mustChangePassword,
  onChangeServerClick,
  onChangePasswordClick,
  onRefreshDataClick,
  onLogoutClick,
  onDismiss,
}) => {
  const resident = residentData?.resident;
  const building = residentData?.building;
  const sipProfile = residentData?.sipProfile;
  const isFamily = Boolean(resident?.isFamilyMember || resident?.familyMember);

  const sipStatusText = (() => {
    if (isSipServerMode(sipProfile)) {
      return `Appels : Poste ${sipProfile?.account?.extension ?? ''} (Provisionné — Natif requis)`;
    }
    if (isIpDirectMode(sipProfile) || (sipProfile?.rtspCameras?.length ?? 0) > 0) {
      return 'Appels : IP Direct (Natif requis sur iOS)';
    }
    return 'Appels : Indisponible';
  })();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <Text style={styles.title}>Paramètres ilicosCloud</Text>

            {/* Resident Profile Card */}
            <View style={styles.profileCard}>
              <View style={styles.rowGap}>
                <MaterialIcons name="person" size={18} color={Colors.ilicGreenDark} />
                <Text style={styles.profileName}>
                  {displayResidentFullName(resident)}
                </Text>
                {isFamily && (
                  <View style={styles.familyChip}>
                    <Text style={styles.familyChipText}>
                      {displayRelationLabel(resident) ?? 'Famille'}
                    </Text>
                  </View>
                )}
              </View>

              {isFamily && Boolean(resident?.primaryResidentName?.trim()) && (
                <View style={styles.rowGap}>
                  <MaterialIcons name="group" size={16} color={Colors.textSecondary} />
                  <Text style={styles.metaText}>
                    Foyer de {resident?.primaryResidentName}
                  </Text>
                </View>
              )}

              {Boolean(building?.name?.trim()) && (
                <View style={styles.rowGap}>
                  <MaterialIcons
                    name="apartment"
                    size={16}
                    color={Colors.textSecondary}
                  />
                  <Text style={styles.metaText}>
                    {building?.name} • {displayResidentLotLabel(resident)}
                  </Text>
                </View>
              )}

              <View style={styles.rowGap}>
                <MaterialIcons
                  name="phone-in-talk"
                  size={16}
                  color={Colors.textSecondary}
                />
                <Text style={styles.metaText}>{sipStatusText}</Text>
              </View>

              <Pressable
                onPress={onChangePasswordClick}
                style={({ pressed }) => [
                  styles.greenOutlinedBtn,
                  pressed && styles.pressed,
                ]}
              >
                <MaterialIcons name="vpn-key" size={18} color={Colors.ilicGreenDark} />
                <Text style={styles.greenOutlinedBtnText}>
                  {mustChangePassword
                    ? 'Changer le mot de passe (Recommandé)'
                    : 'Changer le mot de passe'}
                </Text>
              </Pressable>
            </View>

            {/* Active Server Card */}
            <View style={styles.serverCard}>
              <View style={styles.rowGap}>
                <MaterialIcons name="dns" size={18} color={Colors.ilicGreenDark} />
                <Text style={styles.serverCardTitle}>Serveur actif</Text>
              </View>
              <Text style={styles.serverCardUrl} numberOfLines={2}>
                {serverBaseUrl || 'Non configuré'}
              </Text>
              <Pressable
                onPress={onChangeServerClick}
                style={({ pressed }) => [
                  styles.greenOutlinedBtn,
                  { borderColor: Colors.ilicGreenDark },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.greenOutlinedBtnText}>Changer de serveur</Text>
              </Pressable>
            </View>

            {/* NFC Badge Placeholder Card (when granted by server) */}
            {isNfcGrantedByServer && (
              <View style={styles.nfcCard}>
                <View style={styles.rowGap}>
                  <View style={styles.nfcIconCircle}>
                    <MaterialIcons name="nfc" size={18} color={Colors.doorOrange} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.nfcTitle}>Déverrouillage NFC</Text>
                    <Text style={styles.nfcSub}>
                      Badge mobile autorisé par le serveur
                    </Text>
                  </View>
                </View>
                <Text style={styles.nfcNotice}>
                  Expo Go iOS : l&apos;émulation de badge NFC sans contact (Apple HCE)
                  nécessite une version native dédiée avec habilitation Apple Wallet/HCE.
                </Text>
              </View>
            )}

            <View style={styles.divider} />

            <Pressable
              onPress={onRefreshDataClick}
              disabled={isRefreshing}
              style={({ pressed }) => [
                styles.primaryBtn,
                isRefreshing && { opacity: 0.5 },
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons name="refresh" size={18} color={Colors.white} />
              <Text style={styles.primaryBtnText}>
                {isRefreshing ? 'Synchronisation...' : 'Actualiser les données'}
              </Text>
            </Pressable>

            <Pressable
              onPress={onLogoutClick}
              style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
            >
              <MaterialIcons name="logout" size={18} color={Colors.statusOffline} />
              <Text style={styles.logoutText}>Se déconnecter</Text>
            </Pressable>

            <View style={styles.footerRow}>
              <Pressable onPress={onDismiss} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>Fermer</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 20,
  },
  scrollContent: {
    gap: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  profileCard: {
    backgroundColor: 'rgba(241, 243, 245, 0.7)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: 14,
    gap: 8,
  },
  rowGap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  familyChip: {
    backgroundColor: Colors.ilicGreenLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(120, 190, 32, 0.45)',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  familyChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.ilicGreenDark,
  },
  metaText: {
    flex: 1,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  greenOutlinedBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(90, 150, 21, 0.65)',
    paddingHorizontal: 12,
  },
  greenOutlinedBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ilicGreenDark,
    textAlign: 'center',
  },
  serverCard: {
    backgroundColor: 'rgba(234, 245, 220, 0.5)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(120, 190, 32, 0.35)',
    padding: 14,
    gap: 8,
  },
  serverCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ilicGreenDark,
  },
  serverCardUrl: {
    fontSize: 12,
    color: Colors.textPrimary,
  },
  nfcCard: {
    backgroundColor: 'rgba(253, 242, 233, 0.65)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(230, 126, 34, 0.45)',
    padding: 14,
    gap: 8,
  },
  nfcIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.doorOrangeLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nfcTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  nfcSub: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  nfcNotice: {
    fontSize: 11,
    lineHeight: 15,
    color: Colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.ilicGreenPrimary,
    borderRadius: 14,
    minHeight: 48,
  },
  primaryBtnText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.statusOffline,
    minHeight: 48,
  },
  logoutText: {
    color: Colors.statusOffline,
    fontWeight: '700',
    fontSize: 14,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  closeBtn: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    minHeight: 44,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  pressed: {
    opacity: 0.82,
  },
});
