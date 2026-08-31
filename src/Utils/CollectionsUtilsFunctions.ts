/**
 * Utility functions for working with collections.
 *
 * The class is implemented as a singleton because the functions do not
 * require instance-specific state.
 *
 * The random-dependent functions accept an optional random function.
 * This allows callers to inject a deterministic pseudo-random generator
 * when reproducibility is required.
 */
type TypeChooseEntry<T> = {
    /**
     * Collection from which an element will be selected.
     */
    collection: Array<T> | Set<T>,

    /**
     * Controls the probability bias of the selection.
     *
     * exponent = 1:
     *   uniform selection.
     *
     * exponent > 1:
     *   favors elements near the beginning of the collection.
     *
     * 0 < exponent < 1:
     *   favors elements near the end of the collection.
     */
    exponent?: number,

    /**
     * Random function returning a value in [0, 1).
     * Defaults to Math.random.
     */
    randFunction?: () => number
}


/**
 * Parameters for shuffled().
 */
type TypeShuffledEntry<T> = {

    /**
     * Array to shuffle.
     * The original array is never modified.
     */
    array: Array<T>,

    /**
     * Controls how strongly the original order is preserved.
     *
     * param = 0:
     *   ordering is determined entirely by random values.
     *
     * param = 1:
     *   original ordering is completely preserved.
     *
     * Values between 0 and 1 produce intermediate behavior.
     */
    param?: number,

    /**
     * Random function returning a value in [0, 1).
     * Defaults to Math.random.
     */
    randFunction?: () => number
}


export default class CollectionsUtilsFunctions {

    private static _instance: CollectionsUtilsFunctions;

    /**
     * Constructor is private because this class is a singleton.
     */
    private constructor() { /* intentionally empty */ }

    /**
     * Returns the singleton instance.
     *
     * All calls to getInstance() return the same object.
     */
    static getInstance(): CollectionsUtilsFunctions {

        if (!CollectionsUtilsFunctions._instance) {
            CollectionsUtilsFunctions._instance =
                new CollectionsUtilsFunctions();
        }

        return CollectionsUtilsFunctions._instance;
    }

    /**
     * Selects one element from a collection.
     *
     * The collection may be either an Array or a Set.
     *
     * Selection is based on:
     *
     *   index = floor(random ^ exponent * length)
     *
     * Therefore:
     *
     *   exponent = 1
     *       → uniform distribution
     *
     *   exponent > 1
     *       → bias toward the beginning
     *
     *   0 < exponent < 1
     *       → bias toward the end
     *
     * The random function must return a value in [0, 1).
     *
     * @throws Error if exponent <= 0.
     * @throws Error if the collection is empty.
     * @throws Error if randFunction returns a value outside [0, 1).
     */
    choose<T>(entry: TypeChooseEntry<T>): T {

        /*
         * Array.from() gives us a common representation for both
         * Array<T> and Set<T>.
         *
         * For a Set, its iteration order is preserved.
         */
        const arr = Array.from(entry.collection);

        /*
         * Nullish coalescing is intentional here.
         *
         * `??` means "use 1 only when exponent is undefined/null".
         * In particular, exponent = 0 is NOT silently replaced by 1.
         * This allows the validation below to correctly reject zero.
         */
        const exponent = entry.exponent ?? 1;

        /*
         * Math.random is used unless the caller supplies another
         * random function.
         *
         * Supplying a custom function is useful for deterministic
         * simulations and unit tests.
         */
        const randFunction = entry.randFunction ?? Math.random;

        /*
         * An exponent of zero or a negative exponent does not belong
         * to the supported selection model.
         */
        if (!Number.isFinite(exponent) || exponent <= 0) {
            throw new Error(`El exponent debe ser mayor que cero`);
        }

        /*
         * Selecting from an empty collection is undefined.
         */
        if (arr.length === 0) {
            throw new Error(`El arreglo tiene largo nulo`);
        }

        /*
         * Math.random() and the supplied random functions are expected
         * to return values in [0, 1).
         *
         * In particular, 1 is rejected because:
         *
         *   floor(1 * length) === length
         *
         * and length is not a valid array index.
         */
        const randomNumber = randFunction();
        if (
            !Number.isFinite(randomNumber) ||
            randomNumber < 0 ||
            randomNumber >= 1
        ) {
            throw new Error(
                `randomFunction must return a number between 0 & 1`
            );
        }
        /*
         * Convert the random value into an array index.
         *
         * Because randomNumber < 1, the resulting index is always
         * between 0 and arr.length - 1.
         */
        const index = Math.floor(
            Math.pow(randomNumber, exponent) * arr.length
        );

        return arr[index];
    }


    /**
     * Returns a new array with the elements reordered.
     *
     * This is not a traditional uniform Fisher-Yates shuffle.
     *
     * Instead, every element receives a random sorting value.
     * `param` determines how strongly the original position influences
     * that value.
     *
     * The generated value is:
     *
     *   random * (1 - param) * length
     *       + param * (originalIndex + 1)
     *
     * Therefore:
     *
     *   param = 0
     *       → random ordering
     *
     *   param = 1
     *       → original ordering
     *
     * Intermediate values provide a controlled tendency to preserve
     * the original order.
     *
     * The original array is never modified.
     *
     * @throws Error if param is outside [0, 1].
     */
    shuffled<T>(entry: TypeShuffledEntry<T>): T[] {
        /*
         * `??` is used so that param = 0 remains a valid explicit value.
         */
        const param = entry.param ?? 0;
        const randFunction = entry.randFunction ?? Math.random;
        /*
         * param represents a proportion, so only values in [0, 1]
         * are valid.
         */
        if (
            !Number.isFinite(param) ||
            param < 0 ||
            param > 1
        ) {
            throw new Error(
                `El valor de param debe estar entre 0 y 1.\n` +
                `Provided: ${param}`
            );
        }
        /*
         * Each element is associated with a sorting value.
         *
         * We do not sort the input array directly. This guarantees
         * that shuffled() is non-mutating.
         */
        type Sorter = {
            data: T,
            value: number
        };

        const newList: Sorter[] = [];
        const len = entry.array.length;

        for (let i = 0; i < len; i++) {
            const randomNumber = randFunction();
            /*
             * The random function follows the same contract as
             * Math.random(): values must be in [0, 1).
             */
            if (
                !Number.isFinite(randomNumber) ||
                randomNumber < 0 ||
                randomNumber >= 1
            ) {
                throw new Error(
                    `randomFunction must return a number between 0 & 1`
                );
            }
            /*
             * The random component determines how much the element
             * moves, while the param component pulls it toward its
             * original position.
             */
            const value =
                randomNumber * (1 - param) * len
                + param * (i + 1);


            newList.push({
                data: entry.array[i],
                value
            });
        }
        /*
         * Sort the temporary representation rather than the original
         * array.
         */
        newList.sort((a, b) => a.value - b.value);
        /*
         * Return only the original elements, now in their new order.
         */
        return newList.map((entry) => entry.data);
    }
}