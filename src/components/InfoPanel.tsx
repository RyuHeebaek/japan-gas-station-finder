import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native';
import type { StationWithDistance } from '../types/station';

interface InfoPanelProps {
  station: StationWithDistance | null;
  isFavorite: boolean;
  isDark: boolean;
  onOpenDirections: (station: StationWithDistance) => void;
  onToggleFavorite: (stationId: string) => void;
  onClose: () => void;
}

const InfoPanel = ({
  station,
  isFavorite,
  isDark,
  onOpenDirections,
  onToggleFavorite,
  onClose,
}: InfoPanelProps) => {
  const [panelAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(panelAnim, {
      toValue: station ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [station, panelAnim]);

  return (
    <Animated.View
      pointerEvents={station ? 'auto' : 'none'}
      style={[
        styles.infoPanel,
        isDark ? styles.infoPanelDark : styles.infoPanelLight,
        {
          transform: [
            {
              translateY: panelAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [300, 0],
              }),
            },
          ],
          opacity: panelAnim,
        },
      ]}
    >
      {station && (
        <>
          <Text
            style={[
              styles.infoTitle,
              isDark ? styles.textDark : styles.textLight,
            ]}
          >
            {station.name}
          </Text>
          <Text
            style={[
              styles.fuelPrice,
              isDark ? styles.textDark : styles.textLight,
            ]}
          >
            {station.fuelType} - ¥{station.price}
          </Text>
          <Text
            style={[
              styles.distanceText,
              isDark ? styles.distanceDark : styles.distanceLight,
            ]}
          >
            📍 {station.distance.toFixed(2)} km 거리
          </Text>
          <TouchableOpacity
            style={styles.directionsButton}
            onPress={() => onOpenDirections(station)}
          >
            <Text style={styles.directionsButtonText}>길찾기</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onToggleFavorite(station.id)}>
            <Text style={styles.actionText}>
              {isFavorite ? '⭐ 즐겨찾기 해제' : '☆ 즐겨찾기 추가'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.actionText}>닫기</Text>
          </TouchableOpacity>
        </>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  infoPanel: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
  },
  infoPanelDark: {
    backgroundColor: '#181818',
  },
  infoPanelLight: {
    backgroundColor: '#fff',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  fuelPrice: {
    marginBottom: 4,
  },
  distanceText: {
    fontSize: 13,
  },
  distanceDark: {
    color: '#aaa',
  },
  distanceLight: {
    color: '#666',
  },
  directionsButton: {
    marginTop: 10,
    backgroundColor: '#4A90E2',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  directionsButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  actionText: {
    textAlign: 'right',
    color: '#888',
    marginTop: 10,
  },
  textDark: {
    color: '#fff',
  },
  textLight: {
    color: '#000',
  },
});

export default InfoPanel;
