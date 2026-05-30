type OrgType = 'hardware' | 'lodge'

export type Organization = {
    id: string;
    name: string;
    type: OrgType;
    plan: string;
    avatar: string;
}