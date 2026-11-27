// Config from NEXT_PUBLIC_* env (prefilled by `abx mint-page` into .env.local; set the same in Vercel).
export const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || '11155111');
export const CHAIN_NAME = process.env.NEXT_PUBLIC_CHAIN_NAME || 'Sepolia';
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';
export const TOKEN = (process.env.NEXT_PUBLIC_TOKEN || '') as `0x${string}`;
export const MINTER = (process.env.NEXT_PUBLIC_MINTER || '') as `0x${string}`;
export const COLLECTION_NAME = process.env.NEXT_PUBLIC_COLLECTION_NAME || 'ABX Collection';
export const EXPLORER = process.env.NEXT_PUBLIC_EXPLORER || '';
export const PAGE_SIZE = 12;
// Hosted ABX resolver: rendered thumbnails + live views (the on-chain image field is a placeholder).
export const RESOLVER = process.env.NEXT_PUBLIC_RESOLVER || 'https://resolver.abx.io';
export const tokenBase = (id: number) => RESOLVER + '/t/' + CHAIN_ID + '/' + TOKEN.toLowerCase() + '/' + id;
