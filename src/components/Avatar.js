import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { COLORS, SIZES, RADIUS } from '../constants';

const Avatar = ({
  source,
  name,
  size = 'md', // xs, sm, md, lg, xl
  online = false,
  style,
}) => {
  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length === 1) {
      return parts[0].charAt(0).toUpperCase();
    }
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  const getBackgroundColor = (name) => {
    const colors = [
      COLORS.primary,
      COLORS.secondary,
      '#F59E0B',
      '#EC4899',
      '#8B5CF6',
      '#06B6D4',
    ];
    const index = name ? name.charCodeAt(0) % colors.length : 0;
    return colors[index];
  };

  const sizes = {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 56,
    xl: 80,
  };

  const textSizes = {
    xs: SIZES.xs,
    sm: SIZES.sm,
    md: SIZES.sm,
    lg: SIZES.md,
    xl: SIZES.xl,
  };

  const avatarSize = sizes[size] || sizes.md;
  const textSize = textSizes[size] || textSizes.md;

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.avatar,
          {
            width: avatarSize,
            height: avatarSize,
            borderRadius: avatarSize / 2,
          },
        ]}
      >
        {source ? (
          <Image
            source={source}
            style={[
              styles.image,
              {
                width: avatarSize,
                height: avatarSize,
                borderRadius: avatarSize / 2,
              },
            ]}
          />
        ) : (
          <Text
            style={[
              styles.initials,
              { fontSize: textSize, backgroundColor: getBackgroundColor(name) },
            ]}
          >
            {getInitials(name)}
          </Text>
        )}
      </View>
      {online && (
        <View
          style={[
            styles.onlineIndicator,
            {
              right: size === 'xs' || size === 'sm' ? 0 : 2,
              bottom: size === 'xs' || size === 'sm' ? 0 : 2,
            },
          ]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  avatar: {
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    resizeMode: 'cover',
  },
  initials: {
    color: '#fff',
    fontWeight: '600',
    width: '100%',
    height: '100%',
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  onlineIndicator: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.background,
  },
});

export default Avatar;
