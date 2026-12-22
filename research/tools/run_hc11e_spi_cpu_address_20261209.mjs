// Native ESM replay entrypoint; run only with the pinned upstream core and fixtures.
import {machine} from './verify_fcc_binary_isr.mjs';
import {createSpiRegisterFixture} from './hc11e_spi_register_fixture.mjs';
import {createSpiAddressBus} from './hc11e_spi_address_bus.mjs';
import {runCpuSpiAddressTest} from './test_hc11e_spi_cpu_address_20261209.mjs';
console.log(JSON.stringify(runCpuSpiAddressTest(machine,createSpiRegisterFixture,createSpiAddressBus)));
