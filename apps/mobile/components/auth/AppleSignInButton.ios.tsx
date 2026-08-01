import * as AppleAuthentication from 'expo-apple-authentication';

type Props = { onPress: () => void; variant: 'signIn' | 'signUp' };

export function AppleSignInButton({ onPress, variant }: Props) {
  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={
        variant === 'signUp'
          ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP
          : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
      }
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={14}
      style={{ height: 50 }}
      onPress={onPress}
    />
  );
}
