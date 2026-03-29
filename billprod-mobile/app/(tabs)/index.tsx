import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Package } from 'lucide-react-native';
import { Bill, SummaryStats, DashboardData } from '../../types';
import * as API from '../../services/apiService';
import BillCard from '../../components/BillCard';

export default function DashboardScreen() {
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      // In a real flow, checking Auth happens first
      const [dashData, loadedStats] = await Promise.all([
        API.getDashboardData(),
        API.getStats()
      ]);
      setDashboardData(dashData);
      setStats(loadedStats);
    } catch (e) {
      console.log("Failed to fetch dashboard data (Needs Auth Context)");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0EA5E9" />
      </View>
    );
  }

  // Fallback stats for demonstration if unauthenticated
  const displayStats = stats || { total_spent: 0, total_items: 0, unique_items: 0, total_bills: 0, category_breakdown: {} };
  const recentBills = dashboardData?.recent_bills || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient
        colors={['#0284C7', '#075985']}
        style={styles.headerCard}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerSubtitle}>Total Purchase Value</Text>
            <Text style={styles.headerTitle}>
              ₹{displayStats.total_spent.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <View style={styles.statIconRow}>
              <Package size={16} color="#A7F3D0" />
              <Text style={styles.statLabel}>Total Items</Text>
            </View>
            <Text style={styles.statValue}>{displayStats.total_items.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.statBox}>
            <View style={styles.statIconRow}>
              <Package size={16} color="#DBEAFE" />
              <Text style={styles.statLabel}>Unique SKUs</Text>
            </View>
            <Text style={styles.statValue}>{displayStats.unique_items.toLocaleString('en-IN')}</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Purchase Bills</Text>
        </View>

        {recentBills.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No purchase bills yet. Tap + to add one!</Text>
          </View>
        ) : (
          <View style={styles.billsList}>
            {recentBills.map((bill) => (
              <BillCard key={bill.id} bill={bill} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    paddingBottom: 100,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCard: {
    paddingTop: 40,
    paddingBottom: 80,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  headerSubtitle: {
    color: '#E0F2FE',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  statIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  statLabel: {
    color: '#A7F3D0', // Varies in real UI
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  section: {
    paddingHorizontal: 24,
    marginTop: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptyState: {
    paddingVertical: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 14,
  },
  billsList: {
    gap: 16,
  },
});
