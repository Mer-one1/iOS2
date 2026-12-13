import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ActivityIndicator,
  Image,
  LayoutAnimation,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import { useIlicosApp } from '../context/IlicosAppContext';
import {
  displayRelationLabel,
  displayResidentFullName,
  getCameraDisplayName,
  getDeviceDisplayName,
  HomeSection,
  isDeviceOnline,
  resolvedIsFamilyMember,
} from '../models/ilicosModels';
import { Colors } from '../theme/colors';
import { formatDateTime } from '../utils/dateFormat';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export const MyHomeScreen: React.FC = () => {
  const {
    state,
    derived,
    refreshResidentData,
    openChangePasswordDialog,
    selectSection,
    selectTab,
    selectCamera,
    selectDoorDevice,
    selectElevatorDevice,
    selectElevatorFloor,
    toggleLiveStream,
    fetchSnapshot,
    quickUnlockMatchedCameraDoor,
    unlockSelectedDoor,
    unlockElevator,
    callElevatorToFloor,
  } = useIlicosApp();

  const residentProfile = state.residentData?.resident;
  const isFamily = resolvedIsFamilyMember(residentProfile);
  const isAnyExpanded = state.expandedSection !== null;

  const handleSelectSection = (section: HomeSection) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    selectSection(section);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.scrollContent,
        !isAnyExpanded && styles.scrollContentCentered,
      ]}
      refreshControl={
        <RefreshControl
          refreshing={state.isRefreshingData}
          onRefresh={() => void refreshResidentData(false)}
          tintColor={Colors.ilicGreenPrimary}
        />
      }
    >
      <View style={styles.innerColumn}>
        {isFamily && (
          <View style={styles.familyBanner}>
            <MaterialIcons name="group" size={20} color={Colors.ilicGreenDark} />
            <View style={styles.bannerTextCol}>
              <Text style={styles.familyName}>
                {displayResidentFullName(residentProfile)}
              </Text>
              {Boolean(residentProfile?.primaryResidentName?.trim()) && (
                <Text style={styles.familySub}>
                  Foyer de {residentProfile?.primaryResidentName}
                </Text>
              )}
            </View>
            <View style={styles.familyBadge}>
              <Text style={styles.familyBadgeText}>
                {displayRelationLabel(residentProfile) ?? 'Famille'}
              </Text>
            </View>
          </View>
        )}

        {state.mustChangePassword && (
          <View style={styles.passwordBanner}>
            <MaterialIcons name="vpn-key" size={20} color={Colors.doorOrange} />
            <View style={styles.bannerTextCol}>
              <Text style={styles.passwordBannerTitle}>Mot de passe provisoire</Text>
              <Text style={styles.passwordBannerSub}>
                Définissez votre mot de passe personnel.
              </Text>
            </View>
            <Pressable
              onPress={openChangePasswordDialog}
              style={styles.passwordBannerBtn}
            >
              <Text style={styles.passwordBannerBtnText}>Changer</Text>
            </Pressable>
          </View>
        )}

        {state.syncErrorMessage && (
          <View style={styles.syncErrorBanner}>
            <Text style={styles.syncErrorText}>{state.syncErrorMessage}</Text>
            <Pressable
              onPress={() => void refreshResidentData(false)}
              style={styles.retryBtn}
            >
              <Text style={styles.retryBtnText}>Réessayer</Text>
            </Pressable>
          </View>
        )}

        {/* 3 Circular Hub Tabs */}
        <View style={styles.circlesRow}>
          <HomeCircleTab
            title="Appels Vidéo"
            icon="videocam"
            accentColor={Colors.videoPurple}
            isSelected={state.expandedSection === 'VIDEO_CALLS'}
            isAnyExpanded={isAnyExpanded}
            onPress={() => handleSelectSection('VIDEO_CALLS')}
          />
          <HomeCircleTab
            title="Ouvrir Porte"
            icon="lock-open"
            accentColor={Colors.ilicGreenPrimary}
            isSelected={state.expandedSection === 'OPEN_DOOR'}
            isAnyExpanded={isAnyExpanded}
            onPress={() => handleSelectSection('OPEN_DOOR')}
          />
          <HomeCircleTab
            title="Ascenseur"
            icon="elevator"
            accentColor={Colors.elevatorBlue}
            isSelected={state.expandedSection === 'CALL_ELEVATOR'}
            isAnyExpanded={isAnyExpanded}
            onPress={() => handleSelectSection('CALL_ELEVATOR')}
          />
        </View>

        {state.expandedSection === 'VIDEO_CALLS' && (
          <VideoCallExpandedCard
            onGoToPayments={() => selectTab('PAYMENTS')}
            onSelectCamera={selectCamera}
            onToggleLiveStream={toggleLiveStream}
            onFetchSnapshot={() => void fetchSnapshot()}
            onQuickUnlock={() => void quickUnlockMatchedCameraDoor()}
            state={state}
            derived={derived}
          />
        )}

        {state.expandedSection === 'OPEN_DOOR' && (
          <OpenDoorExpandedCard
            onGoToPayments={() => selectTab('PAYMENTS')}
            onSelectDoor={selectDoorDevice}
            onUnlockDoor={() => void unlockSelectedDoor()}
            state={state}
            derived={derived}
          />
        )}

        {state.expandedSection === 'CALL_ELEVATOR' && (
          <CallElevatorExpandedCard
            onGoToPayments={() => selectTab('PAYMENTS')}
            onSelectElevator={selectElevatorDevice}
            onSelectFloor={selectElevatorFloor}
            onUnlockElevator={() => void unlockElevator()}
            onCallToFloor={(floor) => void callElevatorToFloor(floor)}
            state={state}
            derived={derived}
          />
        )}
      </View>
    </ScrollView>
  );
};

interface HomeCircleTabProps {
  title: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  accentColor: string;
  isSelected: boolean;
  isAnyExpanded: boolean;
  onPress: () => void;
}

const HomeCircleTab: React.FC<HomeCircleTabProps> = ({
  title,
  icon,
  accentColor,
  isSelected,
  isAnyExpanded,
  onPress,
}) => {
  const circleSize = isSelected ? 70 : isAnyExpanded ? 66 : 80;
  const iconSize = isAnyExpanded ? 30 : 35;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.circleTabWrapper, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.circleBtn,
          {
            width: circleSize,
            height: circleSize,
            borderRadius: circleSize / 2,
            backgroundColor: isSelected ? accentColor : Colors.surface,
            borderColor: accentColor,
            borderWidth: isSelected ? 2.5 : 1.5,
          },
        ]}
      >
        <MaterialIcons
          name={icon}
          size={iconSize}
          color={isSelected ? Colors.white : accentColor}
        />
      </View>
      <Text
        style={[
          styles.circleTitle,
          {
            color: isSelected ? accentColor : Colors.textPrimary,
            fontWeight: isSelected ? '800' : '700',
          },
        ]}
        numberOfLines={2}
      >
        {title}
      </Text>
    </Pressable>
  );
};

const PaymentOverdueLockBanner: React.FC<{ onGoToPayments: () => void }> = ({
  onGoToPayments,
}) => (
  <View style={styles.overdueBanner}>
    <MaterialIcons name="warning-amber" size={20} color={Colors.statusOffline} />
    <View style={styles.bannerTextCol}>
      <Text style={styles.overdueTitle}>Verrouillé — Paiement en retard</Text>
      <Text style={styles.overdueSub}>
        Réglez vos factures pour réactiver le déverrouillage à distance.
      </Text>
    </View>
    <Pressable onPress={onGoToPayments} style={styles.overdueActionBtn}>
      <Text style={styles.overdueActionText}>Paiements</Text>
    </Pressable>
  </View>
);

const VideoCallExpandedCard: React.FC<{
  state: ReturnType<typeof useIlicosApp>['state'];
  derived: ReturnType<typeof useIlicosApp>['derived'];
  onSelectCamera: (id: number) => void;
  onToggleLiveStream: () => void;
  onFetchSnapshot: () => void;
  onQuickUnlock: () => void;
  onGoToPayments: () => void;
}> = ({
  state,
  derived,
  onSelectCamera,
  onToggleLiveStream,
  onFetchSnapshot,
  onQuickUnlock,
  onGoToPayments,
}) => {
  const cameras = derived.rtspCameras;
  const selectedCamera = derived.selectedCamera;
  const matchedDevice = selectedCamera
    ? state.residentData?.devices?.find(
        (d) =>
          d.id === selectedCamera.deviceId ||
          (Boolean(selectedCamera.sipExtension) &&
            d.sipExtension === selectedCamera.sipExtension)
      )
    : undefined;
  const canQuickUnlock =
    matchedDevice?.canUnlock !== undefined
      ? matchedDevice.canUnlock
      : !derived.isGlobalPaymentOverdue;

  const hasSnapshotUrl = Boolean(selectedCamera?.snapshotUrl?.trim());

  return (
    <View style={[styles.sectionCard, { borderColor: Colors.videoPurpleLight }]}>
      {!derived.hasIntercoms ? (
        <View style={styles.emptySectionBox}>
          <MaterialIcons name="videocam-off" size={38} color={Colors.textSecondary} />
          <Text style={styles.emptySectionTitle}>Aucun interphone disponible</Text>
        </View>
      ) : (
        <>
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleGroup}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: state.isLiveStreaming
                      ? Colors.statusOnline
                      : Colors.videoPurple,
                  },
                ]}
              />
              <Text style={styles.cardHeading} numberOfLines={1}>
                {selectedCamera ? getCameraDisplayName(selectedCamera) : 'Interphone'}
              </Text>
            </View>
            <View style={styles.expoBadge}>
              <Text style={styles.expoBadgeText}>Mode Aperçu HTTP</Text>
            </View>
          </View>

          {cameras.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
            >
              {cameras.map((cam) => {
                const isSelected = cam.deviceId === selectedCamera?.deviceId;
                return (
                  <Pressable
                    key={cam.deviceId}
                    onPress={() => onSelectCamera(cam.deviceId)}
                    style={[
                      styles.chip,
                      isSelected && {
                        backgroundColor: Colors.videoPurpleLight,
                        borderColor: Colors.videoPurple,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && { color: Colors.videoPurple, fontWeight: '700' },
                      ]}
                    >
                      {getCameraDisplayName(cam)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {/* 16:9 Camera Viewport */}
          <View style={styles.viewport}>
            {state.snapshotUri ? (
              <Image
                source={{ uri: state.snapshotUri }}
                style={styles.snapshotImg}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.viewportPlaceholder}>
                <MaterialIcons name="videocam" size={36} color="#64748B" />
                <Text style={styles.viewportPlaceholderText}>
                  {hasSnapshotUrl
                    ? 'Touchez « Voir Direct » ou l’appareil photo pour charger un aperçu.'
                    : 'Flux RTSP direct non disponible dans Expo Go (aucune URL de capture HTTP fournie).'}
                </Text>
              </View>
            )}

            <View style={styles.liveTag}>
              <View
                style={[
                  styles.liveDot,
                  { backgroundColor: state.isLiveStreaming ? '#EF4444' : '#94A3B8' },
                ]}
              />
              <Text style={styles.liveTagText}>
                {state.isLiveStreaming ? 'DIRECT (SNAPSHOTS)' : 'VEILLE'}
              </Text>
            </View>

            {state.lastSnapshotAt && (
              <View style={styles.timestampTag}>
                <Text style={styles.timestampTagText}>
                  {formatDateTime(state.lastSnapshotAt, true).slice(11)}
                </Text>
              </View>
            )}
          </View>

          {state.streamErrorMessage && (
            <View style={styles.inlineNoticeError}>
              <Text style={styles.inlineNoticeErrorText}>{state.streamErrorMessage}</Text>
            </View>
          )}

          {/* Expo Go SIP / RTSP notice */}
          <View style={styles.expoNoticeCard}>
            <MaterialIcons name="info-outline" size={16} color={Colors.videoPurple} />
            <Text style={styles.expoNoticeText}>
              Expo Go : l&apos;aperçu vidéo utilise le rafraîchissement HTTP des captures.
              L&apos;audio SIP bidirectionnel et le RTSP natif seront activés dans la build
              native iOS.
            </Text>
          </View>

          {!canQuickUnlock && (
            <PaymentOverdueLockBanner onGoToPayments={onGoToPayments} />
          )}

          <View style={styles.videoActionsRow}>
            {/* SIP Call Placeholder Button */}
            <Pressable
              disabled
              style={[styles.callPlaceholderBtn, styles.buttonDisabled]}
            >
              <MaterialIcons name="call" size={18} color={Colors.white} />
              <Text style={styles.callBtnText} numberOfLines={1}>
                Appeler (Natif)
              </Text>
            </Pressable>

            <Pressable
              onPress={onToggleLiveStream}
              disabled={!hasSnapshotUrl}
              style={({ pressed }) => [
                styles.liveToggleBtn,
                !hasSnapshotUrl && styles.buttonDisabled,
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons
                name={state.isLiveStreaming ? 'stop' : 'videocam'}
                size={18}
                color={Colors.videoPurple}
              />
              <Text style={styles.liveToggleText} numberOfLines={1}>
                {state.isLiveStreaming ? 'Arrêter' : 'Voir Direct'}
              </Text>
            </Pressable>

            <Pressable
              onPress={onFetchSnapshot}
              disabled={state.isFetchingSnapshot || !hasSnapshotUrl}
              style={({ pressed }) => [
                styles.snapshotIconBtn,
                (!hasSnapshotUrl || state.isFetchingSnapshot) && styles.buttonDisabled,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Capturer photo"
            >
              {state.isFetchingSnapshot ? (
                <ActivityIndicator size="small" color={Colors.videoPurple} />
              ) : (
                <MaterialIcons name="photo-camera" size={22} color={Colors.textSecondary} />
              )}
            </Pressable>
          </View>

          {selectedCamera && (
            <Pressable
              onPress={onQuickUnlock}
              disabled={!canQuickUnlock || state.isUnlockingDoor}
              style={({ pressed }) => [
                styles.quickUnlockBtn,
                (!canQuickUnlock || state.isUnlockingDoor) && styles.buttonDisabled,
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons name="lock-open" size={18} color={Colors.ilicGreenDark} />
              <Text style={styles.quickUnlockText}>Ouvrir l&apos;accès</Text>
            </Pressable>
          )}

          {state.doorUnlockMessage && (
            <View
              style={[
                styles.feedbackPill,
                state.doorUnlockIsError
                  ? styles.feedbackPillError
                  : styles.feedbackPillSuccess,
              ]}
            >
              <Text
                style={[
                  styles.feedbackPillText,
                  {
                    color: state.doorUnlockIsError
                      ? Colors.onErrorContainer
                      : Colors.ilicGreenDark,
                  },
                ]}
              >
                {state.doorUnlockMessage}
              </Text>
            </View>
          )}
        </>
      )}
    </View>
  );
};

const OpenDoorExpandedCard: React.FC<{
  state: ReturnType<typeof useIlicosApp>['state'];
  derived: ReturnType<typeof useIlicosApp>['derived'];
  onSelectDoor: (id: number) => void;
  onUnlockDoor: () => void;
  onGoToPayments: () => void;
}> = ({ state, derived, onSelectDoor, onUnlockDoor, onGoToPayments }) => {
  const doors = derived.doorDevices;
  const selectedDoor = derived.selectedDoorDevice;
  const canUnlock = selectedDoor?.canUnlock !== false;
  const online = selectedDoor ? isDeviceOnline(selectedDoor) : false;

  return (
    <View
      style={[
        styles.sectionCard,
        { borderColor: Colors.ilicGreenLight, alignItems: 'center' },
      ]}
    >
      {doors.length === 0 ? (
        <Text style={styles.emptyText}>Aucun accès disponible</Text>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
            style={{ width: '100%' }}
          >
            {doors.map((device) => {
              const isSelected = device.id === selectedDoor?.id;
              const devOnline = isDeviceOnline(device);
              return (
                <Pressable
                  key={device.id}
                  onPress={() => onSelectDoor(device.id)}
                  style={[
                    styles.chip,
                    isSelected && {
                      backgroundColor: Colors.ilicGreenLight,
                      borderColor: Colors.ilicGreenPrimary,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.chipDot,
                      {
                        backgroundColor: devOnline
                          ? Colors.statusOnline
                          : Colors.statusOffline,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && { color: Colors.ilicGreenDark, fontWeight: '700' },
                    ]}
                  >
                    {getDeviceDisplayName(device)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {selectedDoor && (
            <>
              <Text
                style={[
                  styles.deviceStatusText,
                  { color: online ? Colors.ilicGreenDark : Colors.statusOffline },
                ]}
              >
                {online ? 'En ligne' : 'Hors ligne'}
              </Text>

              {!canUnlock && (
                <View style={{ width: '100%', marginTop: 12 }}>
                  <PaymentOverdueLockBanner onGoToPayments={onGoToPayments} />
                </View>
              )}

              <Pressable
                onPress={onUnlockDoor}
                disabled={state.isUnlockingDoor || !canUnlock}
                style={({ pressed }) => [
                  styles.unlockCircleOuter,
                  pressed && canUnlock && styles.pressed,
                ]}
              >
                <LinearGradient
                  colors={
                    !canUnlock
                      ? ['#94A3B8', '#64748B']
                      : state.isUnlockingDoor
                        ? [Colors.ilicGreenDark, Colors.ilicGreenPrimary]
                        : [Colors.ilicGreenPrimary, Colors.ilicGreenAccent]
                  }
                  style={styles.unlockCircleGradient}
                >
                  {state.isUnlockingDoor ? (
                    <ActivityIndicator color={Colors.white} size="large" />
                  ) : (
                    <View style={styles.unlockCircleInner}>
                      <MaterialIcons
                        name={canUnlock ? 'lock-open' : 'lock'}
                        size={42}
                        color={Colors.white}
                      />
                      <Text style={styles.unlockCircleLabel}>
                        {canUnlock ? 'OUVRIR' : 'VERROUILLÉ'}
                      </Text>
                    </View>
                  )}
                </LinearGradient>
              </Pressable>
            </>
          )}

          {state.doorUnlockMessage && (
            <View
              style={[
                styles.feedbackPill,
                state.doorUnlockIsError
                  ? styles.feedbackPillError
                  : styles.feedbackPillSuccess,
              ]}
            >
              <Text
                style={[
                  styles.feedbackPillText,
                  {
                    color: state.doorUnlockIsError
                      ? Colors.onErrorContainer
                      : Colors.ilicGreenDark,
                  },
                ]}
              >
                {state.doorUnlockMessage}
              </Text>
            </View>
          )}
        </>
      )}
    </View>
  );
};

const CallElevatorExpandedCard: React.FC<{
  state: ReturnType<typeof useIlicosApp>['state'];
  derived: ReturnType<typeof useIlicosApp>['derived'];
  onSelectElevator: (id: number) => void;
  onSelectFloor: (floor: string) => void;
  onUnlockElevator: () => void;
  onCallToFloor: (floor: string) => void;
  onGoToPayments: () => void;
}> = ({
  state,
  derived,
  onSelectElevator,
  onSelectFloor,
  onUnlockElevator,
  onCallToFloor,
  onGoToPayments,
}) => {
  const elevators = derived.elevatorDevices;
  const selectedElevator = derived.selectedElevatorDevice;
  const allowedFloors = selectedElevator?.allowedFloors ?? [];
  const activeFloor = state.selectedElevatorFloor ?? allowedFloors[0] ?? null;
  const canUnlock = selectedElevator?.canUnlock !== false;
  const online = selectedElevator ? isDeviceOnline(selectedElevator) : false;

  return (
    <View style={[styles.sectionCard, { borderColor: Colors.elevatorBlueLight }]}>
      <View style={styles.cardTopRow}>
        <Text style={styles.cardHeading}>Contrôle Ascenseur</Text>
        <View
          style={[
            styles.readyBadge,
            {
              backgroundColor: state.isElevatorCommandPending
                ? Colors.elevatorBlueLight
                : Colors.surfaceVariant,
            },
          ]}
        >
          <Text
            style={[
              styles.readyBadgeText,
              {
                color: state.isElevatorCommandPending
                  ? Colors.elevatorBlue
                  : Colors.textSecondary,
              },
            ]}
          >
            {state.isElevatorCommandPending ? 'Envoi...' : 'Prêt'}
          </Text>
        </View>
      </View>

      {elevators.length === 0 || !selectedElevator ? (
        <Text style={styles.emptyText}>Aucun ascenseur disponible</Text>
      ) : (
        <>
          {elevators.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
            >
              {elevators.map((elev) => {
                const isSelected = elev.id === selectedElevator.id;
                const devOnline = isDeviceOnline(elev);
                return (
                  <Pressable
                    key={elev.id}
                    onPress={() => onSelectElevator(elev.id)}
                    style={[
                      styles.chip,
                      isSelected && {
                        backgroundColor: Colors.elevatorBlueLight,
                        borderColor: Colors.elevatorBlue,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.chipDot,
                        {
                          backgroundColor: devOnline
                            ? Colors.statusOnline
                            : Colors.statusOffline,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && { color: Colors.elevatorBlue, fontWeight: '700' },
                      ]}
                    >
                      {getDeviceDisplayName(elev)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {/* Dark Slate Digital Elevator Panel */}
          <View style={styles.elevatorConsole}>
            <View style={{ flex: 1 }}>
              <Text style={styles.elevatorConsoleTitle}>
                {getDeviceDisplayName(selectedElevator).toUpperCase()}
              </Text>
              <Text
                style={[
                  styles.elevatorOnlineText,
                  { color: online ? Colors.ilicGreenAccent : '#FF8A80' },
                ]}
              >
                {online ? 'En ligne' : 'Hors ligne'}
              </Text>
              {state.lastElevatorFloor && (
                <Text style={styles.elevatorLastFloor}>
                  Étage {state.lastElevatorFloor}
                </Text>
              )}
              {Boolean(state.elevatorStatusMessage) && (
                <Text
                  style={[
                    styles.elevatorStatusMsg,
                    {
                      color: state.elevatorIsError
                        ? '#FF8A80'
                        : state.isElevatorCommandPending
                          ? Colors.ilicGreenAccent
                          : '#CBD5E1',
                    },
                  ]}
                >
                  {state.elevatorStatusMessage}
                </Text>
              )}
            </View>
            <View style={styles.elevatorIconBox}>
              {state.isElevatorCommandPending ? (
                <ActivityIndicator color={Colors.ilicGreenAccent} size="small" />
              ) : (
                <MaterialIcons
                  name="elevator"
                  size={28}
                  color={state.elevatorIsError ? '#FF8A80' : Colors.elevatorBlue}
                />
              )}
            </View>
          </View>

          {!canUnlock && <PaymentOverdueLockBanner onGoToPayments={onGoToPayments} />}

          {allowedFloors.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.floorsRow}
            >
              {allowedFloors.map((floor) => {
                const isSelected = floor === activeFloor;
                return (
                  <Pressable
                    key={floor}
                    disabled={state.isElevatorCommandPending || !canUnlock}
                    onPress={() => onSelectFloor(floor)}
                    style={[
                      styles.floorPill,
                      isSelected && {
                        backgroundColor: Colors.elevatorBlue,
                        borderColor: Colors.elevatorBlue,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.floorPillText,
                        isSelected && { color: Colors.white },
                      ]}
                    >
                      {floor}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          <View style={styles.elevatorActionsRow}>
            <Pressable
              onPress={onUnlockElevator}
              disabled={state.isElevatorCommandPending || !canUnlock}
              style={({ pressed }) => [
                styles.elevatorOutlinedBtn,
                !canUnlock && { borderColor: Colors.borderSubtle },
                (state.isElevatorCommandPending || !canUnlock) && styles.buttonDisabled,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.elevatorOutlinedText,
                  !canUnlock && { color: Colors.textSecondary },
                ]}
                numberOfLines={1}
              >
                Déverrouiller
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                if (activeFloor) onCallToFloor(activeFloor);
              }}
              disabled={state.isElevatorCommandPending || !canUnlock || !activeFloor}
              style={({ pressed }) => [
                styles.elevatorPrimaryBtn,
                (state.isElevatorCommandPending || !canUnlock || !activeFloor) &&
                  styles.buttonDisabled,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.elevatorPrimaryText} numberOfLines={1}>
                {activeFloor ? `Appeler (${activeFloor})` : 'Appeler'}
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  scrollContentCentered: {
    justifyContent: 'center',
  },
  innerColumn: {
    width: '100%',
    maxWidth: 600,
    gap: 14,
    alignItems: 'center',
  },
  familyBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(234, 245, 220, 0.55)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(120, 190, 32, 0.35)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bannerTextCol: {
    flex: 1,
  },
  familyName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ilicGreenDark,
  },
  familySub: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  familyBadge: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(120, 190, 32, 0.45)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  familyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ilicGreenDark,
  },
  passwordBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(230, 126, 34, 0.12)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(230, 126, 34, 0.45)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  passwordBannerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  passwordBannerSub: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  passwordBannerBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  passwordBannerBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.doorOrange,
  },
  syncErrorBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.errorContainer,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  syncErrorText: {
    flex: 1,
    fontSize: 12,
    color: Colors.onErrorContainer,
  },
  retryBtn: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  retryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.onErrorContainer,
  },
  circlesRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  circleTabWrapper: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
    minHeight: 48,
  },
  circleBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  circleTitle: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 15,
    textAlign: 'center',
  },
  sectionCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  emptySectionBox: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 10,
  },
  emptySectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 14,
  },
  cardTopRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  cardHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  expoBadge: {
    backgroundColor: Colors.videoPurpleLight,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  expoBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.videoPurple,
  },
  chipsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: Colors.surfaceVariant,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  viewport: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 16,
    backgroundColor: Colors.viewportDark,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  snapshotImg: {
    width: '100%',
    height: '100%',
  },
  viewportPlaceholder: {
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 8,
  },
  viewportPlaceholderText: {
    color: '#CBD5E1',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  liveTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveTagText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  timestampTag: {
    position: 'absolute',
    bottom: 8,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  timestampTagText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '600',
  },
  inlineNoticeError: {
    backgroundColor: Colors.errorContainer,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  inlineNoticeErrorText: {
    fontSize: 11,
    color: Colors.onErrorContainer,
  },
  expoNoticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.videoPurpleLight,
    borderRadius: 12,
    padding: 10,
  },
  expoNoticeText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 15,
    color: Colors.videoPurple,
    fontWeight: '500',
  },
  videoActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  callPlaceholderBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: Colors.ilicGreenPrimary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  callBtnText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  liveToggleBtn: {
    flex: 1.05,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.videoPurple,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  liveToggleText: {
    color: Colors.videoPurple,
    fontSize: 13,
    fontWeight: '600',
  },
  snapshotIconBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickUnlockBtn: {
    width: '100%',
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  quickUnlockText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ilicGreenDark,
  },
  deviceStatusText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  unlockCircleOuter: {
    marginVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  unlockCircleGradient: {
    width: 118,
    height: 118,
    borderRadius: 59,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unlockCircleInner: {
    alignItems: 'center',
    gap: 4,
  },
  unlockCircleLabel: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },
  feedbackPill: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  feedbackPillSuccess: {
    backgroundColor: Colors.ilicGreenLight,
    borderColor: Colors.ilicGreenAccent,
  },
  feedbackPillError: {
    backgroundColor: Colors.errorContainer,
    borderColor: Colors.statusOffline,
  },
  feedbackPillText: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  readyBadge: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  readyBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  elevatorConsole: {
    width: '100%',
    backgroundColor: Colors.slateDark,
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  elevatorConsoleTitle: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  elevatorOnlineText: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: '600',
  },
  elevatorLastFloor: {
    marginTop: 4,
    color: Colors.white,
    fontSize: 18,
    fontWeight: '700',
  },
  elevatorStatusMsg: {
    marginTop: 4,
    fontSize: 12,
  },
  elevatorIconBox: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.slateCard,
    justifyContent: 'center',
    alignItems: 'center',
  },
  floorsRow: {
    gap: 8,
    paddingVertical: 4,
  },
  floorPill: {
    minWidth: 52,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: Colors.surfaceVariant,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  floorPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  elevatorActionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  elevatorOutlinedBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.elevatorBlue,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  elevatorOutlinedText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.elevatorBlue,
  },
  elevatorPrimaryBtn: {
    flex: 1.2,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: Colors.elevatorBlue,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  elevatorPrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.white,
  },
  overdueBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.statusOfflineBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(229, 62, 62, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  overdueTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.statusOffline,
  },
  overdueSub: {
    fontSize: 11,
    color: Colors.onErrorContainer,
  },
  overdueActionBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  overdueActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.statusOffline,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.82,
  },
});
