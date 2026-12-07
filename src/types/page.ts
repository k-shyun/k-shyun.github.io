export interface BasePageConfig {
    type: 'about' | 'publication' | 'card' | 'text' | 'cv';
    title: string;
    description?: string;
}

export interface PublicationPageConfig extends BasePageConfig {
    type: 'publication';
    source: string;
}

export interface TextPageConfig extends BasePageConfig {
    type: 'text';
    source: string;
}

export interface CardItem {
    title: string;
    subtitle?: string;
    date?: string;
    content?: string;
    tags?: string[];
    link?: string;
    image?: string;
}

export interface CardPageConfig extends BasePageConfig {
    type: 'card';
    items: CardItem[];
}

export interface CvEntry {
    title: string;
    organization?: string;
    detail?: string;
    bullets?: string[];
    date?: string;
    location?: string;
}

export interface CvSection {
    id: string;
    title: string;
    entries: CvEntry[];
}

export interface CvPageConfig extends BasePageConfig {
    type: 'cv';
    sections: CvSection[];
}
