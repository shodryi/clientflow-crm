import { useEffect, useMemo, useState } from "react";
import { createPendingNotice } from "../lib/pending-notice";

export function usePendingNotice() {
  const [visible, setVisible] = useState(false);
  const notice = useMemo(() => createPendingNotice(setVisible), []);

  useEffect(() => () => notice.dispose(), [notice]);

  return { visible, start: notice.start, finish: notice.finish };
}
