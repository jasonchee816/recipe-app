import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import {
    Keyboard,
    Platform,
    StyleSheet,
    View,
    type KeyboardEvent,
    type KeyboardEventName,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { spacing } from '../../theme/tokens';
import { KeyboardAwareButton } from '../KeyboardAwareButton/KeyboardAwareButton';
import { useKeyboardVisible } from '../hooks/useKeyboardVisible';

const keyboardEvent: KeyboardEvent = {
    isEventFromThisApp: true,
    duration: 250,
    easing: 'keyboard',
    startCoordinates: { screenX: 0, screenY: 800, width: 400, height: 0 },
    endCoordinates: { screenX: 0, screenY: 500, width: 400, height: 300 },
};

let listeners: Partial<Record<KeyboardEventName, (event: KeyboardEvent) => void>>;
let removals: jest.Mock[];

beforeEach(() => {
    listeners = {};
    removals = [];
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
    jest.spyOn(Keyboard, 'addListener').mockImplementation((name, listener) => {
        listeners[name] = listener;
        const remove = jest.fn();
        removals.push(remove);
        return { remove };
    });
});

afterEach(() => {
    jest.restoreAllMocks();
});

test.each(['ios', 'android'] as const)(
    'tracks keyboard visibility on %s and cleans up subscriptions',
    platform => {
        jest.replaceProperty(Platform, 'OS', platform);
        const { result, unmount } = renderHook(() => useKeyboardVisible());
        const show = platform === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hide = platform === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

        expect(result.current).toBe(false);
        act(() => listeners[show]?.(keyboardEvent));
        expect(result.current).toBe(true);
        act(() => listeners[hide]?.(keyboardEvent));
        expect(result.current).toBe(false);

        unmount();
        expect(removals).toHaveLength(2);
        removals.forEach(remove => expect(remove).toHaveBeenCalledTimes(1));
    },
);

test('detects a keyboard that was already visible when mounted', () => {
    jest.mocked(Keyboard.isVisible).mockReturnValue(true);
    const { result } = renderHook(() => useKeyboardVisible());
    expect(result.current).toBe(true);
});

test('removes only the bottom safe-area gap while the keyboard is open and keeps the CTA usable', () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const onPress = jest.fn();
    render(
        <SafeAreaProvider
            initialMetrics={{
                frame: { x: 0, y: 0, width: 400, height: 800 },
                insets: { top: 24, left: 0, right: 0, bottom: 34 },
            }}
        >
            <KeyboardAwareButton label='Sign in' onPress={onPress} />
        </SafeAreaProvider>,
    );
    const footer = screen.UNSAFE_getAllByType(View)[0];
    expect(StyleSheet.flatten(footer.props.style)).toMatchObject({
        paddingBottom: spacing.md + 34,
    });

    act(() => listeners.keyboardWillShow?.(keyboardEvent));
    expect(StyleSheet.flatten(footer.props.style)).toMatchObject({ paddingBottom: spacing.md });
    fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    act(() => listeners.keyboardWillHide?.(keyboardEvent));
    expect(StyleSheet.flatten(footer.props.style)).toMatchObject({
        paddingBottom: spacing.md + 34,
    });
});

test.each([{ disabled: true }, { loading: true }])('forwards unavailable state: %s', state => {
    render(<KeyboardAwareButton label='Sign in' {...state} />);
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
});
