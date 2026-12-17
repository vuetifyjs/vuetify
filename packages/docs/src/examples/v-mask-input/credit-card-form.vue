<template>
  <v-container max-width="500">
    <v-row>
      <v-col cols="12">
        <v-mask-input
          v-model="cardNumber"
          :hint="`Enter ${digits}-digit card number`"
          :mask="cardMask"
          :rules="[
            v => !!v || 'Card number is required',
            v => isComplete || `Card number must be ${digits} digits`
          ]"
          prepend-inner-icon="mdi-credit-card-outline"
          persistent-hint
        >
          <template v-if="isComplete" v-slot:append-inner>
            <svg
              :aria-label="brand.name"
              height="24"
              role="img"
              viewBox="0 0 40 24"
              width="40"
            >
              <rect :fill="brand.color" height="24" rx="4" width="40" />
              <text
                v-if="brand.label"
                fill="#fff"
                font-family="sans-serif"
                font-size="10"
                font-weight="700"
                text-anchor="middle"
                x="20"
                y="16"
              >{{ brand.label }}</text>
              <template v-else-if="brand.circles">
                <circle cx="15" cy="12" fill="#eb001b" r="8" />
                <circle cx="25" cy="12" fill="#f79e1b" fill-opacity=".85" r="8" />
              </template>
              <rect
                v-else
                fill="#fff"
                fill-opacity=".6"
                height="4"
                width="40"
                y="6"
              />
            </svg>
          </template>
        </v-mask-input>
      </v-col>

      <v-col cols="6">
        <v-mask-input
          v-model="expiryDate"
          :mask="expiryDateMask"
          :rules="[
            v => !!v || 'Expiry date is required',
            v => validateExpiryDate(v) || 'Invalid expiry date'
          ]"
          hint="Enter expiry date"
          placeholder="MM/YY"
          prepend-inner-icon="mdi-calendar-blank"
          persistent-hint
        ></v-mask-input>
      </v-col>

      <v-col cols="6">
        <v-mask-input
          v-model="cvv"
          :hint="`${cvvDigits}-digit security code`"
          :mask="'#'.repeat(cvvDigits)"
          :rules="[
            v => !!v || 'CVV is required',
            v => (v.length === cvvDigits && !v.includes('_')) || `CVV must be ${cvvDigits} digits`
          ]"
          placeholder="CVC"
          prepend-inner-icon="mdi-lock-outline"
          persistent-hint
        ></v-mask-input>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, shallowRef } from 'vue'

  const brands = [
    { name: 'American Express', label: 'AMEX', color: '#2e77bc', prefix: /^3[47]/, mask: '#### ###### #####', cvv: 4 },
    { name: 'Mastercard', circles: true, color: '#252525', prefix: /^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/, mask: '#### #### #### ####', cvv: 3 },
    { name: 'Visa', label: 'VISA', color: '#1a1f71', prefix: /^4/, mask: '#### #### #### ####', cvv: 3 },
  ]

  const cardNumber = shallowRef(null)
  const expiryDate = shallowRef(null)
  const cvv = shallowRef(null)

  const expiryDateMask = [{ size: 2, min: 1, max: 12 }, '/', { size: 2 }]
  const genericBrand = { name: 'Card', color: '#757575', mask: '#### #### #### ####', cvv: 3 }

  const brand = computed(() => findBrand(cardNumber.value ?? ''))
  const digits = computed(() => cardMask(cardNumber.value ?? '').replaceAll(' ', '').length)
  const isComplete = computed(() => cardNumber.value?.length === digits.value && !cardNumber.value.includes('_'))
  const cvvDigits = computed(() => brand.value.cvv)

  function findBrand (value) {
    return brands.find(item => item.prefix.test(value)) ?? genericBrand
  }

  function cardMask (value) {
    return findBrand(value).mask
  }

  function validateExpiryDate (date) {
    if (date?.length !== 5 || date.includes('_')) return false

    const [month, year] = date.split('/').map(Number)
    const now = new Date()

    return year * 100 + month >= (now.getFullYear() % 100) * 100 + now.getMonth() + 1
  }
</script>
