"use client";

import { Pager } from "./pager";

/** Pages as links. The addresses are made on the server, because a function cannot be passed to the browser. */
export const LinkPager = ({ page, pages, addresses }: { page: number; pages: number; addresses: string[] }) => <Pager page={page} pages={pages} href={(p) => addresses[p - 1].replace(/\?$/, "")} />;
