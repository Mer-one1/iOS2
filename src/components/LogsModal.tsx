import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccessLog, LogType } from '../models/ilicosModels';
import { Colors } from '../theme/colors';
import { formatDateTime } from '../utils/dateFormat';

interface LogsModalProps {
  visible: boolean;
  logs: AccessLog[];
  onClearLogs: () => void;
  onDismiss: () => void;
}

function logIconMeta(type: LogType): {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  color: string;
} {
  switch (type) {
    case 'DOOR_OPEN':
      return { icon: 'lock-open', color: Colors.ilicGreenPrimary };
    case 'ELEVATOR_CALL':
      return { icon: 'elevator', color: Colors.elevatorBlue };
    case 'VIDEO_CALL':
      return { icon: 'videocam', color: Colors.videoPurple };
    case 'SYSTEM':
    default:
      return { icon: 'info', color: Colors.textSecondary };
  }
}

export const LogsModal: React.FC<LogsModalProps> = ({
  visible,
  logs,
  onClearLogs,
  onDismiss,
}) => (
  <Modal
    visible={visible}
    transparent
    animationType="slide"
    onRequestClose={onDismiss}
  >
    <View style={styles.backdrop}>
      <Pressable style={styles.dismissOverlay} onPress={onDismiss} />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Journal d&apos;Activité</Text>
            <Text style={styles.subtitle}>
              Historique persistant des accès, appels et ascenseur
            </Text>
          </View>

          {logs.length > 0 && (
            <Pressable onPress={onClearLogs} style={styles.clearBtn}>
              <MaterialIcons
                name="delete-outline"
                size={18}
                color={Colors.statusOffline}
              />
              <Text style={styles.clearText}>Effacer</Text>
            </Pressable>
          )}

          <Pressable
            onPress={onDismiss}
            style={styles.closeIconBtn}
            accessibilityLabel="Fermer le journal"
          >
            <MaterialIcons name="close" size={22} color={Colors.textSecondary} />
          </Pressable>
        </View>

        {logs.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Aucun événement enregistré</Text>
          </View>
        ) : (
          <FlatList
            data={logs}
            keyExtractor={(item) => item.id}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const { icon, color } = logIconMeta(item.type);
              const tint = item.isSuccess ? color : Colors.statusOffline;
              return (
                <View style={styles.logCard}>
                  <View
                    style={[styles.iconCircle, { backgroundColor: `${tint}22` }]}
                  >
                    <MaterialIcons name={icon} size={20} color={tint} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.logTitle}>{item.title}</Text>
                    <Text style={styles.logDesc}>{item.description}</Text>
                  </View>
                  <Text style={styles.logTime}>
                    {formatDateTime(item.timestamp, true)}
                  </Text>
                </View>
              );
            }}
          />
        )}
      </SafeAreaView>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '82%',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderSubtle,
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: 8,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.statusOffline,
  },
  closeIconBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyBox: {
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  list: {
    maxHeight: 460,
  },
  listContent: {
    gap: 8,
    paddingBottom: 12,
  },
  logCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surfaceVariant,
    borderRadius: 14,
    padding: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  logDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  logTime: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
});
