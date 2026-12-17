import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CREDIT_QUERY_KEY } from "@/features/subscription/hooks/useCredit";
import type { CreditBalance } from "@/features/subscription/types";
import { shadowingService } from "../services/shadowingService";

/**
 * Xin Nhận xét AI cho một lượt và nhận chữ dần trong `text` (giao diện hiện chữ chạy ra thay vì chờ cả đoạn). Phản hồi
 * cuối kèm số dư credit mới nên cập nhật thẳng vào ví thay vì gọi lại /credits/balance. `onSaved` báo nhận xét đã lưu
 * cho trang giữ lại: đặt ở cấp hook nên vẫn chạy khi học viên đã chuyển câu lúc AI còn đang viết.
 */
export const useAiFeedback = (onSaved?: (attemptId: number, content: string) => void) => {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const mutation = useMutation({
    mutationFn: (attemptId: number) => {
      setText("");
      return shadowingService.streamAiFeedback(attemptId, (piece) => setText((current) => current + piece));
    },
    onSuccess: (result, attemptId) => {
      if (result.credit) queryClient.setQueryData<CreditBalance>(CREDIT_QUERY_KEY, result.credit);
      onSaved?.(attemptId, result.content);
      // Lượt cũ mở lại từ Lịch sử đọc kèm nhận xét: bản đã tải là bản chưa có nhận xét
      void queryClient.invalidateQueries({ queryKey: ["shadowing", "attempt", attemptId] });
    },
    onError: () => {
      // Hết credit hoặc lỗi giữa chừng: đọc lại cho đúng
      void queryClient.invalidateQueries({ queryKey: CREDIT_QUERY_KEY });
    },
  });
  const { reset: resetMutation } = mutation;
  return {
    ...mutation,
    text,
    reset: () => {
      setText("");
      resetMutation();
    },
  };
};
