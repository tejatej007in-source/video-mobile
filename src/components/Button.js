import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { COLORS, SIZES, SPACING, RADIUS } from '../constants';

const Button = ({
  title,
  onPress,
  variant = 'primary', // primary, secondary, outline, ghost
  size = 'md', // sm, md, lg
  disabled = false,
  loading = false,
  icon,
  iconPosition = 'left',
  style,
  textStyle,
  fullWidth = false,
}) => {
  const getButtonStyle = () => {
    const styles = [baseStyles.button, baseStyles[`button_${size}`]];

    switch (variant) {
      case 'secondary':
        styles.push(baseStyles.buttonSecondary);
        break;
      case 'outline':
        styles.push(baseStyles.buttonOutline);
        break;
      case 'ghost':
        styles.push(baseStyles.buttonGhost);
        break;
      default:
        styles.push(baseStyles.buttonPrimary);
    }

    if (disabled || loading) {
      styles.push(baseStyles.buttonDisabled);
    }

    if (fullWidth) {
      styles.push(baseStyles.buttonFullWidth);
    }

    if (style) {
      styles.push(style);
    }

    return styles;
  };

  const getTextStyle = () => {
    const styles = [baseStyles.text, baseStyles[`text_${size}`]];

    switch (variant) {
      case 'outline':
      case 'ghost':
        styles.push(baseStyles.textPrimary);
        break;
      default:
        styles.push(baseStyles.textLight);
    }

    if (textStyle) {
      styles.push(textStyle);
    }

    return styles;
  };

  return (
    <TouchableOpacity
      style={getButtonStyle()}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? COLORS.primary : '#fff'} />
      ) : (
        <>
          {icon && iconPosition === 'left' && icon}
          <Text style={getTextStyle()}>{title}</Text>
          {icon && iconPosition === 'right' && icon}
        </>
      )}
    </TouchableOpacity>
  );
};

const baseStyles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    gap: SPACING.sm,
  },
  button_sm: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
  },
  button_md: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  button_lg: {
    paddingVertical: SPACING.base,
    paddingHorizontal: SPACING.xl,
  },
  buttonPrimary: {
    backgroundColor: COLORS.primary,
  },
  buttonSecondary: {
    backgroundColor: COLORS.secondary,
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  buttonGhost: {
    backgroundColor: 'transparent',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonFullWidth: {
    width: '100%',
  },
  text: {
    fontWeight: '600',
  },
  text_sm: {
    fontSize: SIZES.sm,
  },
  text_md: {
    fontSize: SIZES.base,
  },
  text_lg: {
    fontSize: SIZES.md,
  },
  textLight: {
    color: '#fff',
  },
  textPrimary: {
    color: COLORS.primary,
  },
});

export default Button;
