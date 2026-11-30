import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import * as Animatable from 'react-native-animatable';
import type { StationWithDistance } from '../types/station';

interface StationItemProps {
  station: StationWithDistance;
  isSelected: boolean;
  isFavorite: boolean;
  isDark: boolean;
  onSelect: (station: StationWithDistance) => void;
  onOpenDirections: (station: StationWithDistance) => void;
  onToggleFavorite: (stationId: string) => void;
}

const SELECTED_GRADIENT = ['#e0f0ff', '#ffffff'];
const DEFAULT_GRADIENT = ['#ffffff', '#f8f8f8'];

const StationItem = ({
  station,
  isSelected,
  isFavorite,
  isDark,
  onSelect,
  onOpenDirections,
  onToggleFavorite,
}: StationItemProps) => {
  const priceStyle =
    station.price <= 150
      ? styles.priceLow
      : station.price >= 170
      ? styles.priceHigh
      : styles.priceMedium;

  return (
    <Animatable.View
      animation={isSelected ? 'pulse' : undefined}
      duration={300}
    >
      <TouchableOpacity
        onPress={() => onSelect(station)}
        style={styles.cardWrapper}
      >
        <LinearGradient
          colors={isSelected ? SELECTED_GRADIENT : DEFAULT_GRADIENT}
          style={[
            styles.stationItem,
            isSelected && styles.stationItemSelected,
          ]}
        >
          <View style={styles.headerRow}>
            <Text
              style={[
                styles.stationItemTitle,
                isDark ? styles.textDark : styles.textLight,
              ]}
            >
              {station.name}
            </Text>
            <Text style={styles.stationItemDistance}>
              📍 {station.distance.toFixed(2)} km
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text
              style={[
                styles.fuelText,
                isDark ? styles.textDark : styles.textLight,
              ]}
            >
              ⛽ {station.fuelType}
            </Text>
            <Text style={[styles.priceText, priceStyle]}>¥{station.price}</Text>
          </View>
          <View
            style={[
              styles.footerRow,
              isDark ? styles.footerBorderDark : styles.footerBorderLight,
            ]}
          >
            <TouchableOpacity onPress={() => onOpenDirections(station)}>
              <Text style={styles.directionsText}>길찾기</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onToggleFavorite(station.id)}>
              <Text style={styles.favoriteText}>{isFavorite ? '⭐' : '☆'}</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animatable.View>
  );
};

const styles = StyleSheet.create({
  cardWrapper: {
    marginHorizontal: 12,
    marginVertical: 6,
  },
  stationItem: {
    padding: 16,
    borderBottomWidth: 0,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 12,
    marginVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  stationItemSelected: {
    backgroundColor: '#e6f0ff',
    borderColor: '#007AFF',
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stationItemTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 2,
  },
  stationItemDistance: {
    color: '#4A90E2',
    fontSize: 13,
    fontWeight: '500',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  fuelText: {
    fontSize: 15,
    fontWeight: '500',
  },
  priceText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  priceLow: {
    color: 'green',
  },
  priceMedium: {
    color: 'orange',
  },
  priceHigh: {
    color: 'red',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  footerBorderDark: {
    borderTopColor: '#333',
  },
  footerBorderLight: {
    borderTopColor: '#eee',
  },
  directionsText: {
    color: '#007AFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  favoriteText: {
    fontSize: 18,
  },
  textDark: {
    color: '#fff',
  },
  textLight: {
    color: '#000',
  },
});

export default StationItem;
