import { MaterialIcons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useIlicosApp } from '../context/IlicosAppContext';
import {
  CATEGORY_LABELS,
  CommunityMessage,
  displayResidentLotLabel,
  MessageCategory,
  ROLE_LABELS,
} from '../models/ilicosModels';
import { Colors } from '../theme/colors';
import { formatDateTime } from '../utils/dateFormat';

const CATEGORIES: MessageCategory[] = [
  'ANNOUNCEMENT',
  'MAINTENANCE',
  'SECURITY',
  'NEIGHBORHOOD',
];

function categoryStyle(cat: MessageCategory): {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  tint: string;
  bg: string;
} {
  switch (cat) {
    case 'ANNOUNCEMENT':
      return { icon: 'campaign', tint: Colors.ilicGreenDark, bg: Colors.ilicGreenLight };
    case 'MAINTENANCE':
      return { icon: 'build', tint: Colors.doorOrange, bg: Colors.doorOrangeLight };
    case 'SECURITY':
      return { icon: 'security', tint: Colors.videoPurple, bg: Colors.videoPurpleLight };
    case 'NEIGHBORHOOD':
      return { icon: 'groups', tint: Colors.elevatorBlue, bg: Colors.elevatorBlueLight };
  }
}

export const MessagesTabScreen: React.FC = () => {
  const {
    state,
    refreshCommunityMessages,
    clearMessagesError,
    markMessageAsRead,
    markAllMessagesAsRead,
    deleteCommunityMessage,
  } = useIlicosApp();

  const [selectedCategory, setSelectedCategory] = useState<MessageCategory | null>(null);
  const [expandedMessageId, setExpandedMessageId] = useState<number | null>(null);

  const filteredMessages = useMemo(() => {
    if (!selectedCategory) return state.messages;
    return state.messages.filter((m) => m.category === selectedCategory);
  }, [state.messages, selectedCategory]);

  const buildingTitle = state.residentData?.building?.name?.trim() || 'ilicosCloud';
  const lotLabel = displayResidentLotLabel(state.residentData?.resident);

  return (
    <View style={styles.screen}>
      <FlatList
        data={filteredMessages}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={state.isRefreshingMessages}
            onRefresh={() => void refreshCommunityMessages(false)}
            tintColor={Colors.ilicGreenPrimary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerStack}>
            {/* Residence Header Card */}
            <View style={styles.headerCard}>
              <View style={styles.headerTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.headerTitle}>Vie de la Résidence</Text>
                  <Text style={styles.headerSub}>
                    {lotLabel ? `${buildingTitle} • ${lotLabel}` : buildingTitle}
                  </Text>
                </View>

                <Pressable
                  onPress={() => void refreshCommunityMessages(false)}
                  disabled={state.isRefreshingMessages}
                  style={styles.refreshIconBtn}
                  accessibilityLabel="Actualiser les messages"
                >
                  <MaterialIcons name="refresh" size={22} color={Colors.ilicGreenDark} />
                </Pressable>
              </View>

              {state.unreadMessagesCount > 0 && (
                <View style={styles.unreadRow}>
                  <View style={styles.unreadPill}>
                    <Text style={styles.unreadPillText}>
                      {state.unreadMessagesCount} non lu(s)
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => void markAllMessagesAsRead()}
                    style={styles.markAllBtn}
                  >
                    <MaterialIcons
                      name="done-all"
                      size={16}
                      color={Colors.ilicGreenDark}
                    />
                    <Text style={styles.markAllText}>Tout marquer lu</Text>
                  </Pressable>
                </View>
              )}
            </View>

            {state.messagesErrorMessage && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{state.messagesErrorMessage}</Text>
                <Pressable onPress={clearMessagesError} style={styles.dismissBtn}>
                  <Text style={styles.dismissBtnText}>Fermer</Text>
                </Pressable>
              </View>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              <Pressable
                onPress={() => setSelectedCategory(null)}
                style={[
                  styles.filterChip,
                  selectedCategory === null && styles.filterChipSelected,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    selectedCategory === null && styles.filterChipTextSelected,
                  ]}
                >
                  Tous
                </Text>
              </Pressable>
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() =>
                      setSelectedCategory((prev) => (prev === cat ? null : cat))
                    }
                    style={[
                      styles.filterChip,
                      isSelected && styles.filterChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        isSelected && styles.filterChipTextSelected,
                      ]}
                    >
                      {CATEGORY_LABELS[cat]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => {
          const isExpanded = expandedMessageId === item.id;
          return (
            <MessageCard
              message={item}
              isExpanded={isExpanded}
              onToggleExpand={() => {
                if (!item.isRead) {
                  void markMessageAsRead(item.id);
                }
                setExpandedMessageId((prev) => (prev === item.id ? null : item.id));
              }}
              onDelete={() => void deleteCommunityMessage(item.id)}
            />
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <MaterialIcons name="forum" size={32} color={Colors.ilicGreenDark} />
            </View>
            <Text style={styles.emptyTitle}>Aucun message dans cette catégorie</Text>
            <Text style={styles.emptyBody}>
              Les annonces et informations du syndic ou du gardiennage apparaîtront ici.
            </Text>
          </View>
        }
      />
    </View>
  );
};

const MessageCard: React.FC<{
  message: CommunityMessage;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onDelete: () => void;
}> = ({ message, isExpanded, onToggleExpand, onDelete }) => {
  const { icon, tint, bg } = categoryStyle(message.category);
  const formattedDate = formatDateTime(message.timestamp);

  return (
    <Pressable
      onPress={onToggleExpand}
      style={[
        styles.msgCard,
        !message.isRead && {
          borderColor: Colors.ilicGreenPrimary,
          borderWidth: 1.5,
        },
      ]}
    >
      <View style={styles.msgTopRow}>
        <View style={[styles.msgAvatar, { backgroundColor: bg }]}>
          <MaterialIcons name={icon} size={20} color={tint} />
        </View>

        <View style={{ flex: 1 }}>
          <View style={styles.senderRow}>
            <Text style={styles.senderName} numberOfLines={1}>
              {message.senderName}
            </Text>
            <View style={[styles.roleBadge, { backgroundColor: bg }]}>
              <Text style={[styles.roleBadgeText, { color: tint }]}>
                {message.isFromMe ? 'Moi' : ROLE_LABELS[message.senderRole]}
              </Text>
            </View>
          </View>
          <Text style={styles.msgDate}>
            {formattedDate} • {CATEGORY_LABELS[message.category]}
          </Text>
        </View>

        {message.isPinned && (
          <MaterialIcons name="push-pin" size={16} color={Colors.doorOrange} />
        )}
        {!message.isRead && <View style={styles.unreadDot} />}
      </View>

      <Text
        style={[
          styles.msgSubject,
          { fontWeight: !message.isRead ? '800' : '700' },
        ]}
      >
        {message.subject}
      </Text>

      <Text
        style={styles.msgBody}
        numberOfLines={isExpanded ? undefined : 2}
      >
        {message.body}
      </Text>

      {isExpanded && (
        <View style={styles.expandedFooter}>
          <Text style={styles.collapseHint}>Toucher pour réduire</Text>
          {message.isFromMe && (
            <Pressable
              onPress={onDelete}
              style={styles.deleteBtn}
              accessibilityLabel="Supprimer le message"
            >
              <MaterialIcons
                name="delete-outline"
                size={22}
                color={Colors.textSecondary}
              />
            </Pressable>
          )}
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 12,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  headerStack: {
    gap: 12,
  },
  headerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: 18,
    gap: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  headerSub: {
    marginTop: 2,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  refreshIconBtn: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unreadPill: {
    backgroundColor: Colors.ilicGreenLight,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  unreadPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ilicGreenDark,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: 8,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ilicGreenDark,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.errorContainer,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(229, 62, 62, 0.4)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: Colors.onErrorContainer,
  },
  dismissBtn: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  dismissBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.onErrorContainer,
  },
  chipsRow: {
    gap: 8,
  },
  filterChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChipSelected: {
    backgroundColor: Colors.ilicGreenLight,
    borderColor: Colors.ilicGreenPrimary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterChipTextSelected: {
    color: Colors.ilicGreenDark,
  },
  msgCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: 16,
  },
  msgTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  msgAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  senderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  senderName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  roleBadge: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  msgDate: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.ilicGreenPrimary,
  },
  msgSubject: {
    marginTop: 10,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  msgBody: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
  },
  expandedFooter: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  collapseHint: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.ilicGreenDark,
  },
  deleteBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.ilicGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
