import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { SortOrder } from '../types/station';

interface FilterBarProps {
  isDark: boolean;
  selectedFuel: string;
  sortOrder: SortOrder;
  showOnlyFavorites: boolean;
  followUserLocation: boolean;
  onSelectFuel: (fuel: string) => void;
  onToggleSort: () => void;
  onToggleFavorites: () => void;
  onToggleFollow: () => void;
  onReset: () => void;
}

const FUEL_TYPES = ['전체', '레귤러', '하이옥탄', '디젤'];

const FilterBar = ({
  isDark,
  selectedFuel,
  sortOrder,
  showOnlyFavorites,
  followUserLocation,
  onSelectFuel,
  onToggleSort,
  onToggleFavorites,
  onToggleFollow,
  onReset,
}: FilterBarProps) => {
  const inactiveBg = isDark ? styles.buttonDark : styles.buttonLight;
  const inactiveText = isDark ? styles.textDark : styles.textLight;

  return (
    <View
      style={[
        styles.filterContainer,
        isDark ? styles.containerDark : styles.containerLight,
      ]}
    >
      {FUEL_TYPES.map(type => {
        const active = selectedFuel === type;
        return (
          <TouchableOpacity
            key={type}
            onPress={() => onSelectFuel(type)}
            style={[
              styles.fuelButton,
              active ? styles.fuelButtonSelected : inactiveBg,
            ]}
          >
            <Text style={active ? styles.textSelected : inactiveText}>
              {type}
            </Text>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        onPress={onToggleSort}
        style={[
          styles.fuelButton,
          sortOrder ? styles.fuelButtonSelected : inactiveBg,
        ]}
      >
        <Text style={sortOrder ? styles.textSelected : inactiveText}>
          {sortOrder === 'asc'
            ? '가격 ↑'
            : sortOrder === 'desc'
            ? '가격 ↓'
            : '가격'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onToggleFavorites}
        style={[
          styles.fuelButton,
          showOnlyFavorites ? styles.fuelButtonSelected : inactiveBg,
        ]}
      >
        <Text style={showOnlyFavorites ? styles.textSelected : inactiveText}>
          ⭐ 즐겨찾기
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onToggleFollow}
        style={[
          styles.fuelButton,
          followUserLocation ? styles.fuelButtonSelected : inactiveBg,
        ]}
      >
        <Text style={followUserLocation ? styles.textSelected : inactiveText}>
          {followUserLocation ? '따라가기 ON' : '따라가기 OFF'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onReset}
        style={[styles.fuelButton, inactiveBg]}
      >
        <Text style={inactiveText}>초기화</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  filterContainer: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  containerDark: {
    backgroundColor: '#181818',
  },
  containerLight: {
    backgroundColor: 'white',
  },
  fuelButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#f2f2f2',
    borderRadius: 6,
    marginHorizontal: 4,
  },
  fuelButtonSelected: {
    backgroundColor: '#007AFF',
  },
  buttonDark: {
    backgroundColor: '#282828',
  },
  buttonLight: {
    backgroundColor: '#f2f2f2',
  },
  textSelected: {
    color: '#fff',
  },
  textDark: {
    color: '#fff',
  },
  textLight: {
    color: '#000',
  },
});

export default FilterBar;
