import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useIlicosApp } from '../context/IlicosAppContext';
import {
  displayResidentLotLabel,
  extractBillingNoticeText,
  invoiceFrenchStatus,
  invoicePeriodLabel,
  isInvoiceDisputed,
  isInvoiceLate,
  isInvoicePaid,
  PaymentSummary,
  ServerInvoice,
} from '../models/ilicosModels';
import { Colors } from '../theme/colors';
import { formatAmount, formatDate } from '../utils/dateFormat';

type PaymentFilter = 'ALL' | 'DUE' | 'PAID';

const FILTER_LABELS: { key: PaymentFilter; label: string }[] = [
  { key: 'ALL', label: 'Tous' },
  { key: 'DUE', label: 'À régler' },
  { key: 'PAID', label: 'Payés' },
];

export const PaymentsTabScreen: React.FC = () => {
  const { state, refreshResidentData } = useIlicosApp();
  const [selectedFilter, setSelectedFilter] = useState<PaymentFilter>('ALL');
  const [invoiceReceipt, setInvoiceReceipt] = useState<ServerInvoice | null>(null);

  const paymentsBundle = state.residentData?.payments;
  const summary: PaymentSummary = paymentsBundle?.summary ?? {};
  const invoices = paymentsBundle?.history ?? [];
  const buildingName = state.residentData?.building?.name?.trim() || 'ilicosCloud';
  const residentLot = displayResidentLotLabel(state.residentData?.resident);
  const currency = summary.currency?.trim() || 'DZD';
  const graceNotice = extractBillingNoticeText(
    state.residentData?.resident?.billingGraceNotice
  );

  const filteredInvoices = useMemo(() => {
    if (selectedFilter === 'DUE') return invoices.filter((i) => !isInvoicePaid(i));
    if (selectedFilter === 'PAID') return invoices.filter((i) => isInvoicePaid(i));
    return invoices;
  }, [invoices, selectedFilter]);

  const totalOutstanding = (summary.totalPending ?? 0) + (summary.totalOverdue ?? 0);

  return (
    <View style={styles.screen}>
      <FlatList
        data={filteredInvoices}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={state.isRefreshingData}
            onRefresh={() => void refreshResidentData(false)}
            tintColor={Colors.ilicGreenPrimary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerStack}>
            {/* Balance Hero Card */}
            <LinearGradient
              colors={[
                Colors.ilicGreenDark,
                Colors.ilicGreenPrimary,
                Colors.ilicGreenAccent,
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <View style={styles.heroTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroBuilding}>{buildingName}</Text>
                  {Boolean(residentLot) && (
                    <Text style={styles.heroLot}>{residentLot}</Text>
                  )}
                </View>

                <View style={styles.heroStatusPill}>
                  <MaterialIcons
                    name="account-balance-wallet"
                    size={16}
                    color={Colors.white}
                  />
                  <Text style={styles.heroStatusText}>
                    {(summary.overdueCount ?? 0) > 0
                      ? `${summary.overdueCount} en retard`
                      : (summary.pendingCount ?? 0) > 0
                        ? `${summary.pendingCount} en attente`
                        : 'À jour'}
                  </Text>
                </View>
              </View>

              <Text style={styles.heroOverline}>SOLDE À RÉGLER</Text>
              <Text style={styles.heroBalance}>
                {formatAmount(totalOutstanding)} {currency}
              </Text>

              {(summary.totalOverdue ?? 0) > 0 && (
                <Text style={styles.heroOverdueLine}>
                  Dont en retard : {formatAmount(summary.totalOverdue ?? 0)} {currency}
                </Text>
              )}

              {summary.nextDueInvoice && (
                <Text style={styles.heroNextDue}>
                  Prochaine échéance : {formatDate(summary.nextDueInvoice.dueDate)} (
                  {formatAmount(summary.nextDueInvoice.amount)}{' '}
                  {summary.nextDueInvoice.currency || currency})
                </Text>
              )}

              <View style={styles.heroBottomRow}>
                <Text style={styles.heroTotalPaid}>
                  Total réglé : {formatAmount(summary.totalPaid ?? 0)} {currency}
                </Text>
                <Pressable
                  onPress={() => void refreshResidentData(false)}
                  style={({ pressed }) => [
                    styles.heroRefreshBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialIcons name="refresh" size={18} color={Colors.ilicGreenDark} />
                  <Text style={styles.heroRefreshText}>Actualiser</Text>
                </Pressable>
              </View>
            </LinearGradient>

            {graceNotice && (
              <View style={styles.graceBanner}>
                <MaterialIcons name="warning-amber" size={22} color={Colors.doorOrange} />
                <Text style={styles.graceText}>{graceNotice}</Text>
              </View>
            )}

            {(summary.isOverdue || (summary.overdueCount ?? 0) > 0) && (
              <View style={styles.overdueNotice}>
                <MaterialIcons
                  name="warning-amber"
                  size={22}
                  color={Colors.statusOffline}
                />
                <Text style={styles.overdueNoticeText}>
                  Paiement en retard : le déverrouillage à distance des portes et ascenseurs
                  est suspendu jusqu&apos;à régularisation.
                </Text>
              </View>
            )}

            <View style={styles.filtersRow}>
              {FILTER_LABELS.map((f) => {
                const isSelected = selectedFilter === f.key;
                return (
                  <Pressable
                    key={f.key}
                    onPress={() => setSelectedFilter(f.key)}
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
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <InvoiceCard
            invoice={item}
            fallbackCurrency={currency}
            onReceiptClick={() => setInvoiceReceipt(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <MaterialIcons
                name={
                  selectedFilter === 'DUE' ? 'check-circle' : 'account-balance-wallet'
                }
                size={32}
                color={Colors.ilicGreenDark}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {selectedFilter === 'DUE'
                ? 'Toutes vos factures sont réglées !'
                : 'Aucune facture enregistrée'}
            </Text>
            <Text style={styles.emptyBody}>
              {selectedFilter === 'DUE'
                ? 'Votre compte résident est à jour.'
                : 'Vos avis d’échéance et reçus publiés par le gestionnaire apparaîtront ici.'}
            </Text>
            <Pressable
              onPress={() => void refreshResidentData(false)}
              style={({ pressed }) => [styles.emptyRefreshBtn, pressed && styles.pressed]}
            >
              <MaterialIcons name="refresh" size={18} color={Colors.ilicGreenDark} />
              <Text style={styles.emptyRefreshText}>Actualiser</Text>
            </Pressable>
          </View>
        }
      />

      <Modal
        visible={Boolean(invoiceReceipt)}
        transparent
        animationType="fade"
        onRequestClose={() => setInvoiceReceipt(null)}
      >
        {invoiceReceipt && (
          <View style={styles.modalBackdrop}>
            <View style={styles.receiptCard}>
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.receiptHeader}>
                  <View style={styles.receiptIconBox}>
                    <MaterialIcons
                      name="receipt-long"
                      size={24}
                      color={Colors.ilicGreenDark}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.receiptTitle}>Justificatif de facture</Text>
                    <Text style={styles.receiptSubtitle}>
                      {invoiceReceipt.invoiceNumber?.trim() || `#${invoiceReceipt.id}`}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <ReceiptRow label="Résidence" value={buildingName} />
                {Boolean(residentLot) && <ReceiptRow label="Lot" value={residentLot} />}
                <ReceiptRow
                  label="Type"
                  value={invoiceReceipt.type?.trim() || 'Charge'}
                />
                {invoicePeriodLabel(invoiceReceipt) && (
                  <ReceiptRow
                    label="Période"
                    value={invoicePeriodLabel(invoiceReceipt)!.replace(
                      'Période : ',
                      ''
                    )}
                  />
                )}
                {Boolean(invoiceReceipt.dueDate?.trim()) && (
                  <ReceiptRow
                    label="Échéance"
                    value={formatDate(invoiceReceipt.dueDate)}
                  />
                )}
                {Boolean(invoiceReceipt.createdAt?.trim()) && (
                  <ReceiptRow
                    label="Date d'émission"
                    value={formatDate(invoiceReceipt.createdAt)}
                  />
                )}
                <ReceiptRow
                  label="Montant"
                  value={`${formatAmount(invoiceReceipt.amount)} ${
                    invoiceReceipt.currency?.trim() || currency
                  }`}
                  highlight
                />
                <ReceiptRow label="Statut" value={invoiceFrenchStatus(invoiceReceipt)} />
                <ReceiptRow
                  label="Moyen"
                  value={invoiceReceipt.method?.trim() || 'Non précisé'}
                />
                <ReceiptRow
                  label="Date de paiement"
                  value={formatDate(invoiceReceipt.paidDate)}
                />
                {Boolean(invoiceReceipt.reference?.trim()) && (
                  <ReceiptRow label="Référence" value={invoiceReceipt.reference!} />
                )}
                {Boolean(invoiceReceipt.note?.trim()) && (
                  <ReceiptRow label="Note" value={invoiceReceipt.note!} />
                )}

                <Pressable
                  onPress={() => setInvoiceReceipt(null)}
                  style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.closeBtnText}>Fermer</Text>
                </Pressable>
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
};

const InvoiceCard: React.FC<{
  invoice: ServerInvoice;
  fallbackCurrency: string;
  onReceiptClick: () => void;
}> = ({ invoice, fallbackCurrency, onReceiptClick }) => {
  const currency = invoice.currency?.trim() || fallbackCurrency;
  const paid = isInvoicePaid(invoice);
  const late = isInvoiceLate(invoice);
  const disputed = isInvoiceDisputed(invoice);

  const statusColor = paid
    ? Colors.ilicGreenDark
    : late
      ? Colors.statusOffline
      : disputed
        ? Colors.videoPurple
        : Colors.doorOrange;

  const statusBg = paid
    ? Colors.ilicGreenLight
    : late
      ? Colors.statusOfflineBg
      : disputed
        ? Colors.videoPurpleLight
        : Colors.doorOrangeLight;

  const periodText = invoicePeriodLabel(invoice);

  return (
    <View style={styles.invoiceCard}>
      <View style={styles.invoiceTopRow}>
        <View style={[styles.invoiceIconBox, { backgroundColor: statusBg }]}>
          <MaterialIcons name="apartment" size={22} color={statusColor} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.invoiceNumber}>
            {invoice.invoiceNumber?.trim() || `Facture #${invoice.id}`}
          </Text>
          <Text style={styles.invoiceMeta}>
            {invoice.type?.trim() || 'Charge'}
            {invoice.dueDate?.trim()
              ? ` • Échéance : ${formatDate(invoice.dueDate)}`
              : ''}
          </Text>
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.invoiceAmount}>
            {formatAmount(invoice.amount)} {currency}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
            <Text style={[styles.statusBadgeText, { color: statusColor }]}>
              {invoiceFrenchStatus(invoice)}
            </Text>
          </View>
        </View>
      </View>

      {periodText && <Text style={styles.invoiceDetail}>{periodText}</Text>}
      {Boolean(invoice.note?.trim()) && (
        <Text style={styles.invoiceDetail}>{invoice.note}</Text>
      )}
      {Boolean(invoice.createdAt?.trim()) && (
        <Text style={styles.invoiceIssued}>
          Émise le {formatDate(invoice.createdAt)}
        </Text>
      )}

      {paid && (
        <View style={styles.paidFooter}>
          <View style={styles.paidInfoRow}>
            <MaterialIcons
              name="check-circle"
              size={16}
              color={Colors.ilicGreenPrimary}
            />
            <Text style={styles.paidInfoText}>
              {invoice.method?.trim() || 'Réglé'}
              {invoice.paidDate?.trim() ? ` • ${formatDate(invoice.paidDate)}` : ''}
            </Text>
          </View>

          <Pressable
            onPress={onReceiptClick}
            style={({ pressed }) => [styles.receiptBtn, pressed && styles.pressed]}
          >
            <MaterialIcons name="receipt-long" size={16} color={Colors.ilicGreenDark} />
            <Text style={styles.receiptBtnText}>Détails</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

const ReceiptRow: React.FC<{ label: string; value: string; highlight?: boolean }> = ({
  label,
  value,
  highlight = false,
}) => (
  <View style={styles.receiptRow}>
    <Text style={styles.receiptRowLabel}>{label}</Text>
    <Text
      style={[
        styles.receiptRowValue,
        highlight && {
          fontSize: 15,
          fontWeight: '800',
          color: Colors.ilicGreenDark,
        },
      ]}
    >
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 14,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  headerStack: {
    gap: 14,
  },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroBuilding: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '700',
  },
  heroLot: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
  },
  heroStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroStatusText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  heroOverline: {
    marginTop: 16,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  heroBalance: {
    color: Colors.white,
    fontSize: 30,
    fontWeight: '800',
  },
  heroOverdueLine: {
    marginTop: 4,
    color: '#FFEBEE',
    fontSize: 12,
    fontWeight: '700',
  },
  heroNextDue: {
    marginTop: 6,
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
  },
  heroBottomRow: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroTotalPaid: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 12,
    fontWeight: '600',
  },
  heroRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.white,
    borderRadius: 12,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  heroRefreshText: {
    color: Colors.ilicGreenDark,
    fontSize: 13,
    fontWeight: '700',
  },
  graceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.doorOrangeLight,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(230, 126, 34, 0.5)',
    padding: 14,
  },
  graceText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  overdueNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.statusOfflineBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(229, 62, 62, 0.5)',
    padding: 14,
  },
  overdueNoticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.statusOffline,
  },
  filtersRow: {
    flexDirection: 'row',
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
  invoiceCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: 16,
    gap: 6,
  },
  invoiceTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  invoiceIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  invoiceNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  invoiceMeta: {
    marginTop: 2,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  invoiceAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  statusBadge: {
    marginTop: 4,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  invoiceDetail: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  invoiceIssued: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  paidFooter: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  paidInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  paidInfoText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  receiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  receiptBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.ilicGreenDark,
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
  emptyRefreshBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  emptyRefreshText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ilicGreenDark,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  receiptCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '85%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 22,
  },
  receiptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  receiptIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.ilicGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  receiptTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  receiptSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ilicGreenDark,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 14,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    gap: 8,
  },
  receiptRowLabel: {
    flex: 0.42,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  receiptRowValue: {
    flex: 0.58,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'right',
  },
  closeBtn: {
    marginTop: 18,
    backgroundColor: Colors.ilicGreenPrimary,
    borderRadius: 14,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 15,
  },
  pressed: {
    opacity: 0.82,
  },
});
