import React from 'react';
import { FlatList, StyleSheet } from 'react-native';
import type { StationWithDistance } from '../types/station';
import StationItem from './StationItem';

interface StationListProps {
  listRef: React.RefObject<FlatList<StationWithDistance> | null>;
  stations: StationWithDistance[];
  selectedStation: StationWithDistance | null;
  favorites: string[];
  isDark: boolean;
  onSelectStation: (station: StationWithDistance) => void;
  onOpenDirections: (station: StationWithDistance) => void;
  onToggleFavorite: (stationId: string) => void;
}

const StationList = ({
  listRef,
  stations,
  selectedStation,
  favorites,
  isDark,
  onSelectStation,
  onOpenDirections,
  onToggleFavorite,
}: StationListProps) => {
  return (
    <FlatList
      ref={listRef}
      data={stations}
      keyExtractor={(item: StationWithDistance) => item.id}
      style={[
        styles.stationList,
        isDark ? styles.stationListDark : styles.stationListLight,
      ]}
      contentContainerStyle={styles.contentContainer}
      extraData={selectedStation}
      renderItem={({ item }: { item: StationWithDistance }) => (
        <StationItem
          station={item}
          isSelected={selectedStation?.id === item.id}
          isFavorite={favorites.includes(item.id)}
          isDark={isDark}
          onSelect={onSelectStation}
          onOpenDirections={onOpenDirections}
          onToggleFavorite={onToggleFavorite}
        />
      )}
    />
  );
};

const styles = StyleSheet.create({
  stationList: {
    position: 'absolute',
    bottom: 130,
    left: 0,
    right: 0,
    maxHeight: 180,
    backgroundColor: 'white',
  },
  stationListDark: {
    backgroundColor: '#111',
  },
  stationListLight: {
    backgroundColor: '#fff',
  },
  contentContainer: {
    paddingBottom: 30,
  },
});

export default StationList;
