import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Bill } from '../types';
import { Receipt, Trash2 } from './Icons';

interface BillCardProps {
  bill: Bill;
  onDelete?: (id: string) => void;
}

const BillCard: React.FC<BillCardProps> = ({ bill, onDelete }) => {
  return (
    <View style={styles.card}>
      <View style={styles.iconContainer}>
        <Receipt size={24} color="#0EA5E9" />
      </View>
      <View style={styles.contentContainer}>
        <View style={styles.header}>
          <Text style={styles.merchantName} numberOfLines={1}>
            {bill.merchantName}
          </Text>
          <Text style={styles.amount}>
            {bill.currency || '₹'}
            {bill.totalAmount?.toLocaleString('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }) || '0.00'}
          </Text>
        </View>
        <View style={styles.subheader}>
          <Text style={styles.date}>{bill.date}</Text>
          <View style={styles.tagsContainer}>
            <View style={styles.countTag}>
              <Text style={styles.countText}>
                {bill.productCount ?? (bill.products?.length || 0)} Items
              </Text>
            </View>
            <View style={styles.categoryTag}>
              <Text style={styles.categoryText}>{bill.category}</Text>
            </View>
          </View>
        </View>
        {!!bill.description && (
          <Text style={styles.description} numberOfLines={2}>
            {bill.description}
          </Text>
        )}
      </View>
      {onDelete && (
        <Pressable
          style={styles.deleteButton}
          onPress={() => onDelete(bill.id)}
        >
          <Trash2 size={18} color="#CBD5E1" />
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    borderColor: '#F1F5F9',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  iconContainer: {
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 12,
    marginRight: 16,
  },
  contentContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  merchantName: {
    fontWeight: '700',
    fontSize: 16,
    color: '#1E293B',
    flex: 1,
    paddingRight: 8,
  },
  amount: {
    fontWeight: '700',
    fontSize: 16,
    color: '#0F172A',
  },
  subheader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  date: {
    fontSize: 12,
    color: '#64748B',
  },
  tagsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
  },
  categoryTag: {
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0EA5E9',
  },
  description: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 8,
    lineHeight: 18,
  },
  deleteButton: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default BillCard;
