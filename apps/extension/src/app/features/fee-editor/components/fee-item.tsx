import { useState } from 'react';

import { AnimatePresence, motion } from 'framer-motion';
import { Stack } from 'leather-styles/jsx';

import { FormError } from '@app/components/form-error';

import { type Fee, useFeeEditorContextWithOptionalFees } from '../fee-editor.context';
import { FeeItemButton } from './fee-item-button';
import { FeeRateItemLayout } from './fee-rate-item.layout';
import { FeeValueItemLayout } from './fee-value-item.layout';

interface FeeItemProps {
  fee: Fee;
}
export function FeeItem({ fee }: FeeItemProps) {
  const [isTouched, setIsTouched] = useState(false);
  const { availableBalance, feeType, marketData, onSetSelectedFee, selectedFee } =
    useFeeEditorContextWithOptionalFees();

  const isSelected = selectedFee?.priority === fee.priority;
  const isInsufficientBalance = selectedFee
    ? availableBalance.amount.isLessThan(selectedFee.txFee.amount)
    : false;
  const showInsufficientBalanceError = isTouched && isInsufficientBalance;

  return (
    <FeeItemButton
      onClick={() => {
        setIsTouched(true);
        onSetSelectedFee(fee);
      }}
      disabled={isInsufficientBalance}
      isSelected={isSelected}
    >
      <Stack gap="0">
        {feeType === 'fee-rate' ? <FeeRateItemLayout fee={fee} marketData={marketData} /> : null}
        {feeType === 'fee-value' ? <FeeValueItemLayout fee={fee} marketData={marketData} /> : null}
        <AnimatePresence>
          {showInsufficientBalanceError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{
                type: 'spring',
                duration: 0.3,
                bounce: 0,
                opacity: { duration: 0.2 },
              }}
            >
              <FormError text="Available balance insufficient" />
            </motion.div>
          )}
        </AnimatePresence>
      </Stack>
    </FeeItemButton>
  );
}
