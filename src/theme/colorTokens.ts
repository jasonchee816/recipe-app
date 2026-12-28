type ColorFamily = {
    main: string;
    onMain: string;
    surface: string;
    onSurface: string;
};

export type ColorTokens = {
    primary: ColorFamily;
    secondary: ColorFamily;
    accent: ColorFamily;
    warning: ColorFamily;
    negative: ColorFamily;
    success: ColorFamily;
    neutral: {
        background: string;
        surface: string;
        text: string;
        muted: string;
        border: string;
    };
};

// Components consume theme roles, not individual hex values or colour names.
export const lightColorTokens: ColorTokens = {
    primary: {
        main: '#495C28',
        onMain: '#FFFFFF',
        surface: '#EDF2E2',
        onSurface: '#394525',
    },
    secondary: {
        main: '#705A8F',
        onMain: '#FFFFFF',
        surface: '#EEE8F7',
        onSurface: '#25271E',
    },
    accent: {
        main: '#6B5918',
        onMain: '#FFFFFF',
        surface: '#F6EDBC',
        onSurface: '#394525',
    },
    warning: {
        main: '#805400',
        onMain: '#FFFFFF',
        surface: '#FFF0CC',
        onSurface: '#624000',
    },
    negative: {
        main: '#A2382B',
        onMain: '#FFFFFF',
        surface: '#FCEEEA',
        onSurface: '#A2382B',
    },
    success: {
        main: '#2E653F',
        onMain: '#FFFFFF',
        surface: '#E6F3E8',
        onSurface: '#245332',
    },
    neutral: {
        background: '#FAF9F6',
        surface: '#FFFFFF',
        text: '#25271E',
        muted: '#64675D',
        border: '#D8DAD0',
    },
};

export const darkColorTokens: ColorTokens = {
    primary: {
        main: '#C1D49A',
        onMain: '#222D14',
        surface: '#303C23',
        onSurface: '#E1E7CC',
    },
    secondary: {
        main: '#D0BCEB',
        onMain: '#352443',
        surface: '#383044',
        onSurface: '#F5F4EB',
    },
    accent: {
        main: '#E5CE78',
        onMain: '#382F0E',
        surface: '#393621',
        onSurface: '#E1E7CC',
    },
    warning: {
        main: '#F0C36A',
        onMain: '#402D00',
        surface: '#40321C',
        onSurface: '#F5D99B',
    },
    negative: {
        main: '#FFB4A5',
        onMain: '#561E16',
        surface: '#412B27',
        onSurface: '#FFB4A5',
    },
    success: {
        main: '#A5D6AE',
        onMain: '#173C22',
        surface: '#243C2B',
        onSurface: '#BCE5C3',
    },
    neutral: {
        background: '#191C16',
        surface: '#242820',
        text: '#F5F4EB',
        muted: '#B9BEB0',
        border: '#545B4B',
    },
};
