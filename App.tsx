import { MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  ChangePasswordModal,
  MustChangePasswordPromptModal,
} from './src/components/ChangePasswordModal';
import { LogsModal } from './src/components/LogsModal';
import { SettingsModal } from './src/components/SettingsModal';
import { IlicosAppProvider, useIlicosApp } from './src/context/IlicosAppContext';
import { displayResidentLotLabel, MainTab } from './src/models/ilicosModels';
import { LoginScreen } from './src/screens/LoginScreen';
import { MessagesTabScreen } from './src/screens/MessagesTabScreen';
import { MyHomeScreen } from './src/screens/MyHomeScreen';
import { PaymentsTabScreen } from './src/screens/PaymentsTabScreen';
import {
  ServerSetupScreen,
  ServerUrlEditorModal,
} from './src/screens/ServerSetupScreen';
import { Colors } from './src/theme/colors';

const IL_LOGO = require('./assets/ilicos-logo.png');

const TABS: {
  key: MainTab;
  title: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
}[] = [
  { key: 'HOME', title: 'Domicile', icon: 'home' },
  { key: 'PAYMENTS', title: 'Paiements', icon: 'account-balance-wallet' },
  { key: 'MESSAGES', title: 'Messages', icon: 'forum' },
];

const RootNavigator: React.FC = () => {
  const {
    state,
    clearServerCheckError,
    verifyAndSaveServerUrl,
    clearLoginError,
    dismissSessionReplacedAlert,
    openChangeServerDialog,
    dismissChangeServerDialog,
    login,
    refreshResidentData,
    selectTab,
    setLogsSheetOpen,
    setSettingsOpen,
    clearLogs,
    openChangePasswordDialog,
    dismissChangePasswordDialog,
    dismissMustChangePasswordPrompt,
    clearChangePasswordError,
    submitChangePassword,
    logout,
  } = useIlicosApp();

  const buildingName = state.residentData?.building?.name?.trim() || '';
  const lotLabel = displayResidentLotLabel(state.residentData?.resident);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {state.authDestination === 'LOADING' && (
        <View style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={Colors.ilicGreenPrimary} />
        </View>
      )}

      {state.authDestination === 'SERVER_SETUP' && (
        <ServerSetupScreen
          initialUrl={state.lastServerUrl || state.serverBaseUrl}
          isChecking={state.isCheckingServer}
          errorMessage={state.serverCheckError}
          onClearError={clearServerCheckError}
          onVerifyAndConnect={(raw) => void verifyAndSaveServerUrl(raw)}
        />
      )}

      {state.authDestination === 'LOGIN' && (
        <LoginScreen
          serverBaseUrl={state.serverBaseUrl}
          initialUsername={state.lastLoginUsername}
          initialPassword={state.lastLoginPassword}
          initialRememberCredentials={state.rememberCredentials}
          isLoggingIn={state.isLoggingIn}
          errorMessage={state.loginError}
          sessionExpiredMessage={state.sessionExpiredMessage}
          sessionReplacedAlert={state.sessionReplacedAlert}
          onDismissSessionReplacedAlert={dismissSessionReplacedAlert}
          onClearError={clearLoginError}
          onChangeServerClick={openChangeServerDialog}
          onLoginSubmit={(user, pass, remember) => void login(user, pass, remember)}
        />
      )}

      {state.authDestination === 'MAIN' && (
        <SafeAreaView style={styles.mainShell} edges={['top', 'bottom']}>
          {/* Top App Bar */}
          <View style={styles.topBar}>
            <View style={styles.brandCol}>
              <Image
                source={IL_LOGO}
                style={[
                  styles.topLogo,
                  { height: buildingName ? 28 : 34 },
                ]}
                resizeMode="contain"
              />
              {Boolean(buildingName) && (
                <Text style={styles.buildingSub} numberOfLines={1}>
                  {lotLabel ? `${buildingName} • ${lotLabel}` : buildingName}
                </Text>
              )}
            </View>

            <View style={styles.topActions}>
              <View
                style={[
                  styles.connBadge,
                  {
                    backgroundColor: state.isReachable
                      ? Colors.ilicGreenLight
                      : Colors.surfaceVariant,
                  },
                ]}
              >
                <View
                  style={[
                    styles.connDot,
                    {
                      backgroundColor: state.isReachable
                        ? Colors.statusOnline
                        : Colors.statusWarning,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.connText,
                    {
                      color: state.isReachable
                        ? Colors.ilicGreenDark
                        : Colors.textSecondary,
                    },
                  ]}
                >
                  {state.isReachable ? 'Connecté' : 'Hors ligne'}
                </Text>
              </View>

              <Pressable
                onPress={() => void refreshResidentData(false)}
                disabled={state.isRefreshingData}
                style={styles.iconBtn}
                accessibilityLabel="Actualiser les données"
              >
                <MaterialIcons
                  name="refresh"
                  size={22}
                  color={Colors.textSecondary}
                />
              </Pressable>

              <Pressable
                onPress={() => setLogsSheetOpen(true)}
                style={styles.iconBtn}
                accessibilityLabel="Journal d'accès"
              >
                <MaterialIcons
                  name="history"
                  size={22}
                  color={Colors.textSecondary}
                />
              </Pressable>

              <Pressable
                onPress={() => setSettingsOpen(true)}
                style={styles.iconBtn}
                accessibilityLabel="Paramètres"
              >
                <MaterialIcons
                  name="settings"
                  size={22}
                  color={Colors.textSecondary}
                />
              </Pressable>
            </View>
          </View>

          {/* Active Tab Content */}
          <View style={styles.tabBody}>
            {state.selectedTab === 'HOME' && <MyHomeScreen />}
            {state.selectedTab === 'PAYMENTS' && <PaymentsTabScreen />}
            {state.selectedTab === 'MESSAGES' && <MessagesTabScreen />}
          </View>

          {/* Bottom Tab Bar */}
          <View style={styles.bottomBar}>
            {TABS.map((tab) => {
              const isSelected = state.selectedTab === tab.key;
              const showBadge =
                tab.key === 'MESSAGES' && state.unreadMessagesCount > 0;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => selectTab(tab.key)}
                  style={styles.bottomTabItem}
                >
                  <View
                    style={[
                      styles.tabIconPill,
                      isSelected && { backgroundColor: Colors.ilicGreenLight },
                    ]}
                  >
                    <MaterialIcons
                      name={tab.icon}
                      size={22}
                      color={
                        isSelected ? Colors.ilicGreenDark : Colors.textSecondary
                      }
                    />
                    {showBadge && (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>
                          {state.unreadMessagesCount > 9
                            ? '9+'
                            : String(state.unreadMessagesCount)}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.bottomTabLabel,
                      {
                        color: isSelected
                          ? Colors.ilicGreenDark
                          : Colors.textSecondary,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}
                  >
                    {tab.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <SettingsModal
            visible={state.isSettingsOpen}
            serverBaseUrl={state.serverBaseUrl}
            residentData={state.residentData}
            isRefreshing={state.isRefreshingData}
            isNfcGrantedByServer={state.isNfcGrantedByServer}
            mustChangePassword={state.mustChangePassword}
            onChangeServerClick={openChangeServerDialog}
            onChangePasswordClick={openChangePasswordDialog}
            onRefreshDataClick={() => {
              void refreshResidentData(false);
              setSettingsOpen(false);
            }}
            onLogoutClick={() => void logout()}
            onDismiss={() => setSettingsOpen(false)}
          />

          <MustChangePasswordPromptModal
            visible={
              state.isMustChangePasswordPromptVisible &&
              !state.isChangePasswordDialogOpen
            }
            onChangeNowClick={openChangePasswordDialog}
            onLaterClick={dismissMustChangePasswordPrompt}
          />

          <ChangePasswordModal
            visible={state.isChangePasswordDialogOpen}
            isSubmitting={state.isChangingPassword}
            errorMessage={state.changePasswordError}
            successMessage={state.changePasswordSuccessMessage}
            onClearError={clearChangePasswordError}
            onSubmit={(curr, next, confirm) =>
              void submitChangePassword(curr, next, confirm)
            }
            onDismiss={dismissChangePasswordDialog}
          />

          <LogsModal
            visible={state.isLogsSheetOpen}
            logs={state.logs}
            onClearLogs={() => void clearLogs()}
            onDismiss={() => setLogsSheetOpen(false)}
          />
        </SafeAreaView>
      )}

      <ServerUrlEditorModal
        visible={state.isChangeServerDialogOpen}
        currentUrl={state.serverBaseUrl || state.lastServerUrl}
        isSignedIn={state.authDestination === 'MAIN'}
        isChecking={state.isCheckingServer}
        errorMessage={state.serverCheckError}
        onClearError={clearServerCheckError}
        onDismiss={dismissChangeServerDialog}
        onVerifyAndSave={(newUrl) => void verifyAndSaveServerUrl(newUrl)}
      />
    </View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <IlicosAppProvider>
        <RootNavigator />
      </IlicosAppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  mainShell: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  brandCol: {
    flex: 1,
    marginRight: 8,
  },
  topLogo: {
    width: 112,
    alignSelf: 'flex-start',
  },
  buildingSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 2,
  },
  connDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  connText: {
    fontSize: 10,
    fontWeight: '700',
  },
  iconBtn: {
    width: 40,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBody: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 6,
    paddingBottom: 4,
  },
  bottomTabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    gap: 3,
  },
  tabIconPill: {
    minWidth: 54,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.statusOffline,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  bottomTabLabel: {
    fontSize: 11,
  },
});
