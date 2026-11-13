/**
 * TL-B Decoder Component
 * Decodes raw TL-B serialized data to human-readable JSON
 * Integrates with TLB Editor functionality
 */

import React, { useState, useCallback } from 'react';
import {
  Box, Button, Input, Text, Stack, Divider, Alert, AlertIcon, Textarea
} from '@chakra-ui/react';
import { tlDecodeBase64, tlDecodeHex, tlEncodeJson, parseTonAddress, parseTonAmount } from '@/tlbutils/tlBDecoder';

interface TLDecoderProps {
  onDecodeComplete?: (result: any) => void;
}

export const TLDecoder: React.FC<TLDecoderProps> = ({ onDecodeComplete }) => {
  const [inputData, setInputData] = useState('');
  const [inputType, setInputType] = useState<'base64' | 'hex'>('base64');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);

  const decode = useCallback(async () => {
    if (!inputData) {
      setError('لطفاً داده را وارد کنید');
      return;
    }

    setIsDecoding(true);
    setError(null);
    setResult(null);

    try {
      let decoded: any;
      if (inputType === 'base64') {
        decoded = tlDecodeBase64(inputData);
      } else {
        decoded = tlDecodeHex(inputData);
      }

      setResult(decoded);
      onDecodeComplete?.(decoded);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsDecoding(false);
    }
  }, [inputData, inputType, onDecodeComplete]);

  const checkAddress = useCallback(() => {
    if (!inputData) return;
    const addr = parseTonAddress(inputData);
    if (addr) {
      setResult({ ...result, detectedAddress: addr });
    }
  }, [inputData, result]);

  const checkAmount = useCallback(() => {
    if (!inputData) return;
    const amount = parseTonAmount(inputData);
    if (amount) {
      setResult({ ...result, detectedAmount: amount });
    }
  }, [inputData, result]);

  const encode = useCallback(() => {
    try {
      const encoded = tlEncodeJson(result?.json || {});
      setInputData(encoded);
      setInputType('base64');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [result]);

  return (
    <Stack spacing={4}>
      <Box
        as="h3"
        fontSize="lg"
        fontWeight="bold"
        color="white"
        display="flex"
        alignItems="center"
        gap={2}
      >
        <span color="neon.cyan">🔐</span> TL-B Decoder — رمزگشای داده‌های تلی‌ب
      </Box>

      {/* Input Section */}
      <Stack spacing={2}>
        <Text fontSize="sm" fontWeight="semibold" color="neon.cyan" mb={1}>
          ورودی داده (Base64 یا Hex)
        </Text>
        <Stack direction="row" gap={2}>
          <Input
            placeholder="داده را اینجا وارد کنید..."
            value={inputData}
            onChange={(e) => setInputData(e.target.value)}
            fontFamily="mono"
            fontSize="xs"
            flex={1}
          />
          <Button
            onClick={decode}
            isLoading={isDecoding}
            size="sm"
          >
            رمزگشایی
          </Button>
        </Stack>
        <Stack direction="row" gap={2}>
          <Button
            onClick={() => setInputType('base64')}
            isActive={inputType === 'base64'}
            size="sm"
            variant="ghost"
          >
            Base64
          </Button>
          <Button
            onClick={() => setInputType('hex')}
            isActive={inputType === 'hex'}
            size="sm"
            variant="ghost"
          >
            Hex
          </Button>
        </Stack>
      </Stack>

      <Divider />

      {/* Quick Actions */}
      <Stack direction="row" gap={2}>
        <Button
          onClick={checkAddress}
          size="sm"
          variant="outline"
        >
          شناسایی آدرس TON
        </Button>
        <Button
          onClick={checkAmount}
          size="sm"
          variant="outline"
        >
          شناسایی مقدار TON
        </Button>
        <Button
          onClick={encode}
          size="sm"
          variant="outline"
        >
          Encode (JSON→TL-B)
        </Button>
      </Stack>

      {error && (
        <Alert status="error" mt={2}>
          <AlertIcon />
          {error}
        </Alert>
      )}

      {/* Results */}
      {result && (
        <Box border="1px" borderColor="neon.cyan/30" bg="dark-900/40" p={4} rounded="lg">
          <Text fontSize="sm" fontWeight="semibold" color="neon.cyan" mb={2}>
            نتيجة رمزگشایی
          </Text>
          
          {result.detectedAddress && (
            <Alert status="success" mb={2}>
              <AlertIcon />
              آدرس شناسایی شده: <Text fontFamily="mono" color="neon.blue">{result.detectedAddress}</Text>
            </Alert>
          )}
          
          {result.detectedAmount && (
            <Alert status="success" mb={2}>
              <AlertIcon />
              مقدار شناسایی شده: <Text fontFamily="mono" color="neon.green">{result.detectedAmount} nanoTON</Text>
            </Alert>
          )}

          <Stack spacing={2}>
            <Text fontSize="xs" fontWeight="bold" color="slate-400">JSON:</Text>
            <Textarea
              value={JSON.stringify(result.json, null, 2)}
              readOnly
              fontFamily="mono"
              fontSize="xs"
              h={120}
              bg="dark-800"
              color="white"
            />
          </Stack>

          <Stack spacing={2}>
            <Text fontSize="xs" fontWeight="bold" color="slate-400">Hex:</Text>
            <Textarea
              value={result.hex || ''}
              readOnly
              fontFamily="mono"
              fontSize="xs"
              h={60}
              bg="dark-800"
              color="neon.green"
            />
          </Stack>

          {result.decoded && result.decoded.length > 0 && (
            <Stack spacing={1}>
              <Text fontSize="xs" fontWeight="bold" color="slate-400">چ�ل‌های درaktenode:</Text>
              {result.decoded.map((d: any, idx: number) => (
                <Text key={idx} fontSize="xs" fontFamily="mono" color="slate-300">
                  {d.type}: {typeof d.value === 'string' ? d.value.substring(0, 100) : JSON.stringify(d.value)}
                </Text>
              ))}
            </Stack>
          )}
        </Box>
      )}
    </Stack>
  );
};
