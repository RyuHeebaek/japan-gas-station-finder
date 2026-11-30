import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { Station } from '../types/station';

interface SearchBarProps {
  isDark: boolean;
  searchKeyword: string;
  suggestions: Station[];
  recentSearches: string[];
  onChangeKeyword: (text: string) => void;
  onSubmitKeyword: (keyword: string) => void;
  onSelectSuggestion: (name: string) => void;
  onSelectRecent: (keyword: string) => void;
  onDeleteRecent: (keyword: string) => void;
}

const SearchBar = ({
  isDark,
  searchKeyword,
  suggestions,
  recentSearches,
  onChangeKeyword,
  onSubmitKeyword,
  onSelectSuggestion,
  onSelectRecent,
  onDeleteRecent,
}: SearchBarProps) => {
  return (
    <>
      <TextInput
        style={[
          styles.searchInput,
          isDark ? styles.searchInputDark : styles.searchInputLight,
        ]}
        placeholder="주유소 이름 검색"
        placeholderTextColor={isDark ? '#aaa' : '#888'}
        returnKeyType="search"
        value={searchKeyword}
        onChangeText={onChangeKeyword}
        onSubmitEditing={e => {
          onSubmitKeyword(e?.nativeEvent?.text ?? searchKeyword);
        }}
      />

      {searchKeyword.length > 0 && (
        <View
          style={[
            styles.suggestionsContainer,
            isDark ? styles.suggestionsDark : styles.suggestionsLight,
          ]}
        >
          {suggestions.map(station => (
            <TouchableOpacity
              key={station.id}
              onPress={() => onSelectSuggestion(station.name)}
              style={styles.suggestionItem}
            >
              <Text style={isDark ? styles.textDark : styles.textLight}>
                {station.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {recentSearches.length > 0 && (
        <View style={styles.recentSearchesContainer}>
          {recentSearches.map(keyword => {
            const isSelected = searchKeyword === keyword;
            const chipBgStyle = isSelected
              ? isDark
                ? styles.recentChipSelectedDark
                : styles.recentChipSelectedLight
              : isDark
              ? styles.recentChipDark
              : styles.recentChipLight;

            return (
              <View key={keyword} style={[styles.recentChip, chipBgStyle]}>
                <TouchableOpacity
                  onPress={() => onSelectRecent(keyword)}
                  style={styles.recentChipKeywordButton}
                  accessibilityRole="button"
                  accessibilityLabel={`${keyword} 검색`}
                >
                  <Text style={isDark ? styles.textDark : styles.textLight}>
                    {keyword}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onDeleteRecent(keyword)}
                  style={styles.recentChipDeleteButton}
                  hitSlop={{ top: 6, bottom: 6, left: 0, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={`${keyword} 삭제`}
                >
                  <Text style={styles.recentChipDeleteText}>✕</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  searchInput: {
    position: 'absolute',
    top: 110,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  searchInputDark: {
    backgroundColor: '#222',
    color: '#fff',
    borderColor: '#444',
  },
  searchInputLight: {
    backgroundColor: '#fff',
    color: '#000',
    borderColor: '#ccc',
  },
  suggestionsContainer: {
    position: 'absolute',
    top: 150,
    left: 20,
    right: 20,
    borderRadius: 8,
    padding: 6,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  suggestionsDark: {
    backgroundColor: '#222',
  },
  suggestionsLight: {
    backgroundColor: '#fff',
  },
  suggestionItem: {
    paddingVertical: 4,
  },
  recentSearchesContainer: {
    position: 'absolute',
    top: 160,
    left: 20,
    right: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  recentChip: {
    borderRadius: 14,
    marginRight: 6,
    marginBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  recentChipLight: {
    backgroundColor: '#eee',
  },
  recentChipDark: {
    backgroundColor: '#222',
  },
  recentChipSelectedLight: {
    backgroundColor: '#cce5ff',
  },
  recentChipSelectedDark: {
    backgroundColor: '#225577',
  },
  recentChipKeywordButton: {
    paddingVertical: 4,
    paddingLeft: 10,
    paddingRight: 6,
  },
  recentChipDeleteButton: {
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 10,
  },
  textDark: {
    color: '#fff',
  },
  textLight: {
    color: '#000',
  },
  recentChipDeleteText: {
    color: '#888',
  },
});

export default SearchBar;
